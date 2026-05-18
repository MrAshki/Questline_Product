import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  CoachSportDisciplineApprovalStatus,
  CoachVerificationStatus,
  Prisma,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { ListAdminCoachVerificationsDto } from "./dto/list-admin-coach-verifications.dto";
import {
  type DisciplineDecisionDto,
  type ReviewCoachVerificationDto
} from "./dto/review-coach-verification.dto";

const adminRoles: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.MODERATOR];
const reasonRequiredStatuses = new Set<string>([
  CoachVerificationStatus.REJECTED,
  CoachVerificationStatus.NEEDS_MORE_INFO,
  CoachVerificationStatus.SUSPENDED,
  CoachSportDisciplineApprovalStatus.REJECTED,
  CoachSportDisciplineApprovalStatus.NEEDS_MORE_INFO,
  CoachSportDisciplineApprovalStatus.SUSPENDED
]);

type VerificationWithDetails = Prisma.CoachVerificationGetPayload<{
  include: typeof verificationInclude;
}>;

const verificationInclude = {
  coachProfile: {
    include: {
      user: true,
      disciplineApprovals: {
        where: {
          deletedAt: null
        },
        include: {
          sportDiscipline: true
        },
        orderBy: {
          createdAt: "asc"
        }
      }
    }
  },
  documents: {
    where: {
      deletedAt: null
    },
    orderBy: {
      uploadedAt: "asc"
    }
  }
} satisfies Prisma.CoachVerificationInclude;

@Injectable()
export class AdminCoachVerificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: SafeUser, query: ListAdminCoachVerificationsDto) {
    this.assertAdmin(user);

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.CoachVerificationWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.coachVerification.findMany({
        where,
        include: verificationInclude,
        orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.coachVerification.count({ where })
    ]);

    return {
      items: items.map((verification) => this.toVerificationResponse(verification)),
      page,
      limit,
      total
    };
  }

  async getById(user: SafeUser, id: string) {
    this.assertAdmin(user);

    return this.toVerificationResponse(await this.readVerificationOrThrow(id));
  }

  async review(user: SafeUser, id: string, dto: ReviewCoachVerificationDto) {
    this.assertAdmin(user);
    this.assertReviewReasons(dto);

    await this.prisma.$transaction(async (tx) => {
      const verification = await tx.coachVerification.findFirst({
        where: {
          id,
          deletedAt: null
        },
        include: {
          coachProfile: true
        }
      });

      if (!verification) {
        throw new NotFoundException("Coach verification not found");
      }

      this.assertReviewTransition(verification.status, dto.status);

      const now = new Date();
      const decisions = dto.disciplineDecisions ?? [];

      if (decisions.length > 0) {
        await this.applyDisciplineDecisions(
          tx,
          verification.coachProfileId,
          decisions,
          user.id,
          now
        );
      } else if (dto.status === CoachVerificationStatus.APPROVED) {
        await tx.coachSportDisciplineApproval.updateMany({
          where: {
            coachProfileId: verification.coachProfileId,
            status: CoachSportDisciplineApprovalStatus.PENDING_REVIEW,
            deletedAt: null
          },
          data: {
            status: CoachSportDisciplineApprovalStatus.APPROVED,
            reviewedAt: now,
            reviewedById: user.id,
            reviewReason: null
          }
        });
      }

      await tx.coachVerification.update({
        where: { id: verification.id },
        data: {
          status: dto.status,
          reviewedAt: now,
          reviewedById: user.id,
          reviewReason: dto.reviewReason?.trim() || null
        }
      });

      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          action: readAuditAction(dto.status),
          targetType: "CoachVerification",
          targetId: verification.id,
          metadata: {
            event: "COACH_VERIFICATION_REVIEW",
            previousStatus: verification.status,
            newStatus: dto.status,
            disciplineDecisions: decisions.map((decision) => ({
              sportDisciplineId: decision.sportDisciplineId,
              status: decision.status,
              hasReviewReason: Boolean(decision.reviewReason?.trim())
            }))
          }
        }
      });
    });

    return this.toVerificationResponse(await this.readVerificationOrThrow(id));
  }

  private assertAdmin(user: SafeUser): void {
    if (!user.role || !adminRoles.includes(user.role)) {
      throw new ForbiddenException("Admin review access is required");
    }
  }

  private assertReviewReasons(dto: ReviewCoachVerificationDto): void {
    if (reasonRequiredStatuses.has(dto.status) && !dto.reviewReason?.trim()) {
      throw new BadRequestException("Review reason is required for this status");
    }

    const missingReasonDecision = dto.disciplineDecisions?.find(
      (decision) =>
        reasonRequiredStatuses.has(decision.status) &&
        !decision.reviewReason?.trim()
    );

    if (missingReasonDecision) {
      throw new BadRequestException(
        "Discipline review reason is required for this status"
      );
    }
  }

  private assertReviewTransition(
    currentStatus: CoachVerificationStatus,
    nextStatus: ReviewCoachVerificationDto["status"]
  ): void {
    if (currentStatus === CoachVerificationStatus.DRAFT) {
      throw new BadRequestException("Draft verification cannot be reviewed");
    }

    if (
      currentStatus === CoachVerificationStatus.APPROVED &&
      nextStatus !== CoachVerificationStatus.SUSPENDED
    ) {
      throw new BadRequestException(
        "Approved verification can only be suspended"
      );
    }
  }

  private async applyDisciplineDecisions(
    tx: Prisma.TransactionClient,
    coachProfileId: string,
    decisions: DisciplineDecisionDto[],
    reviewedById: string,
    reviewedAt: Date
  ): Promise<void> {
    const sportDisciplineIds = decisions.map(({ sportDisciplineId }) => sportDisciplineId);

    if (new Set(sportDisciplineIds).size !== sportDisciplineIds.length) {
      throw new BadRequestException("Duplicate discipline decisions are not allowed");
    }

    const existingApprovals = await tx.coachSportDisciplineApproval.findMany({
      where: {
        coachProfileId,
        sportDisciplineId: {
          in: sportDisciplineIds
        },
        deletedAt: null
      },
      select: {
        id: true,
        sportDisciplineId: true
      }
    });

    if (existingApprovals.length !== decisions.length) {
      throw new BadRequestException(
        "One or more discipline approvals do not exist"
      );
    }

    const approvalByDisciplineId = new Map(
      existingApprovals.map((approval) => [approval.sportDisciplineId, approval])
    );

    await Promise.all(
      decisions.map((decision) => {
        const approval = approvalByDisciplineId.get(decision.sportDisciplineId);

        if (!approval) {
          throw new BadRequestException(
            "One or more discipline approvals do not exist"
          );
        }

        return tx.coachSportDisciplineApproval.update({
          where: {
            id: approval.id
          },
          data: {
            status: decision.status,
            reviewedAt,
            reviewedById,
            reviewReason: decision.reviewReason?.trim() || null
          }
        });
      })
    );
  }

  private async readVerificationOrThrow(id: string) {
    const verification = await this.prisma.coachVerification.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: verificationInclude
    });

    if (!verification) {
      throw new NotFoundException("Coach verification not found");
    }

    return verification;
  }

  private toVerificationResponse(verification: VerificationWithDetails) {
    const profile = verification.coachProfile;
    const user = profile.user;

    return {
      id: verification.id,
      status: verification.status,
      submittedAt: verification.submittedAt,
      reviewedAt: verification.reviewedAt,
      reviewedById: verification.reviewedById,
      reviewReason: verification.reviewReason,
      createdAt: verification.createdAt,
      updatedAt: verification.updatedAt,
      coachProfile: {
        id: profile.id,
        userId: profile.userId,
        publicName: profile.publicName,
        legalFirstName: profile.legalFirstName,
        legalLastName: profile.legalLastName,
        nationalId: profile.nationalId,
        bio: profile.bio,
        phone: profile.phone,
        city: profile.city,
        address: profile.address,
        shebaNumber: profile.shebaNumber,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      },
      user: {
        id: user.id,
        mobile: user.mobile,
        email: user.email,
        role: user.role,
        status: user.status,
        displayName: user.displayName,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      selectedDisciplines: profile.disciplineApprovals.map((approval) => ({
        id: approval.id,
        sportDisciplineId: approval.sportDisciplineId,
        status: approval.status,
        reviewedAt: approval.reviewedAt,
        reviewedById: approval.reviewedById,
        reviewReason: approval.reviewReason,
        sportDiscipline: {
          id: approval.sportDiscipline.id,
          code: approval.sportDiscipline.code,
          nameFa: approval.sportDiscipline.nameFa,
          nameEn: approval.sportDiscipline.nameEn
        }
      })),
      documents: verification.documents.map((document) => ({
        id: document.id,
        type: document.type,
        storageKey: document.storageKey,
        fileName: document.fileName,
        mimeType: document.mimeType,
        sportDisciplineId: document.sportDisciplineId,
        uploadedAt: document.uploadedAt
      }))
    };
  }
}

function readAuditAction(status: ReviewCoachVerificationDto["status"]): string {
  if (status === CoachVerificationStatus.APPROVED) {
    return "APPROVE";
  }

  if (status === CoachVerificationStatus.REJECTED) {
    return "REJECT";
  }

  if (status === CoachVerificationStatus.SUSPENDED) {
    return "SUSPEND";
  }

  return "UPDATE";
}
