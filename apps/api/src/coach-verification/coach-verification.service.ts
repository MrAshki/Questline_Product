import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable
} from "@nestjs/common";
import {
  CoachSportDisciplineApprovalStatus,
  CoachVerificationDocumentType,
  CoachVerificationStatus,
  Prisma,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { SubmitCoachVerificationDto } from "./dto/submit-coach-verification.dto";

type VerificationRecord = Prisma.CoachVerificationGetPayload<{
  include: {
    coachProfile: true;
    documents: {
      where: {
        deletedAt: null;
      };
      orderBy: {
        uploadedAt: "asc";
      };
    };
  };
}>;

type DisciplineApprovalRecord = Prisma.CoachSportDisciplineApprovalGetPayload<{
  include: {
    sportDiscipline: true;
  };
}>;

@Injectable()
export class CoachVerificationService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus(user: SafeUser) {
    this.assertCoach(user);

    const verification = await this.ensureDraftVerification(user.id);

    return this.readStatusPayload(verification.coachProfileId);
  }

  async submit(user: SafeUser, dto: SubmitCoachVerificationDto) {
    this.assertCoach(user);
    this.assertRequiredDocuments(dto);

    const coachProfileId = await this.prisma.$transaction(async (tx) => {
      const profile = await this.ensureCoachProfile(tx, user.id);
      const verification = await this.ensureVerification(tx, profile.id);

      if (
        verification.status === CoachVerificationStatus.PENDING_REVIEW ||
        verification.status === CoachVerificationStatus.APPROVED
      ) {
        throw new ConflictException(
          "Verification cannot be changed while it is pending review or approved"
        );
      }

      const disciplines = await this.readActiveDisciplines(
        tx,
        dto.sportDisciplineIds
      );

      await this.assertDocumentDisciplines(tx, dto, disciplines.map(({ id }) => id));

      const now = new Date();

      await tx.coachProfile.update({
        where: { id: profile.id },
        data: {
          legalFirstName: dto.legalFirstName,
          legalLastName: dto.legalLastName,
          nationalId: dto.nationalId,
          address: dto.address,
          phone: dto.phone,
          shebaNumber: dto.shebaNumber
        }
      });

      await tx.coachVerification.update({
        where: { id: verification.id },
        data: {
          status: CoachVerificationStatus.PENDING_REVIEW,
          submittedAt: now,
          reviewedAt: null,
          reviewedById: null,
          reviewReason: null
        }
      });

      await this.reconcileDisciplineApprovals(
        tx,
        profile.id,
        disciplines.map(({ id }) => id),
        now
      );
      await this.replaceDocuments(tx, verification.id, dto, now);

      return profile.id;
    });

    return this.readStatusPayload(coachProfileId);
  }

  private assertCoach(user: SafeUser): void {
    if (user.role !== UserRole.COACH) {
      throw new ForbiddenException("Coach role is required");
    }
  }

  private async ensureDraftVerification(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const profile = await this.ensureCoachProfile(tx, userId);
      const verification = await this.ensureVerification(tx, profile.id);

      return {
        ...verification,
        coachProfile: profile
      };
    });
  }

  private async ensureCoachProfile(
    tx: Prisma.TransactionClient,
    userId: string
  ) {
    return tx.coachProfile.upsert({
      where: { userId },
      create: { userId },
      update: {
        deletedAt: null
      }
    });
  }

  private async ensureVerification(
    tx: Prisma.TransactionClient,
    coachProfileId: string
  ) {
    return tx.coachVerification.upsert({
      where: { coachProfileId },
      create: {
        coachProfileId,
        status: CoachVerificationStatus.DRAFT
      },
      update: {
        deletedAt: null
      }
    });
  }

  private async readStatusPayload(coachProfileId: string) {
    const [verification, selectedDisciplines] = await Promise.all([
      this.prisma.coachVerification.findUniqueOrThrow({
        where: { coachProfileId },
        include: {
          coachProfile: true,
          documents: {
            where: {
              deletedAt: null
            },
            orderBy: {
              uploadedAt: "asc"
            }
          }
        }
      }),
      this.prisma.coachSportDisciplineApproval.findMany({
        where: {
          coachProfileId,
          deletedAt: null
        },
        include: {
          sportDiscipline: true
        },
        orderBy: {
          createdAt: "asc"
        }
      })
    ]);

    return this.toStatusResponse(verification, selectedDisciplines);
  }

  private toStatusResponse(
    verification: VerificationRecord,
    selectedDisciplines: DisciplineApprovalRecord[]
  ) {
    const profile = verification.coachProfile;

    return {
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
      verification: {
        id: verification.id,
        status: verification.status,
        submittedAt: verification.submittedAt,
        reviewedAt: verification.reviewedAt,
        reviewedById: verification.reviewedById,
        reviewReason: verification.reviewReason,
        createdAt: verification.createdAt,
        updatedAt: verification.updatedAt
      },
      selectedDisciplines: selectedDisciplines.map((approval) => ({
        id: approval.id,
        sportDisciplineId: approval.sportDisciplineId,
        status: approval.status,
        reviewedAt: approval.reviewedAt,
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

  private assertRequiredDocuments(dto: SubmitCoachVerificationDto): void {
    const hasNationalId = dto.documents.some(
      ({ type }) => type === CoachVerificationDocumentType.NATIONAL_ID
    );
    const hasCredential = dto.documents.some(
      ({ type }) =>
        type === CoachVerificationDocumentType.SPORT_CERTIFICATE ||
        type === CoachVerificationDocumentType.CREDENTIAL
    );

    if (!hasNationalId) {
      throw new BadRequestException("National ID document is required");
    }

    if (!hasCredential) {
      throw new BadRequestException(
        "Sport certificate or credential document is required"
      );
    }
  }

  private async readActiveDisciplines(
    tx: Prisma.TransactionClient,
    sportDisciplineIds: string[]
  ) {
    const disciplines = await tx.sportDiscipline.findMany({
      where: {
        id: {
          in: sportDisciplineIds
        },
        isActive: true,
        deletedAt: null
      }
    });

    if (disciplines.length !== sportDisciplineIds.length) {
      throw new BadRequestException("One or more sport disciplines are invalid");
    }

    return disciplines;
  }

  private async assertDocumentDisciplines(
    tx: Prisma.TransactionClient,
    dto: SubmitCoachVerificationDto,
    selectedDisciplineIds: string[]
  ): Promise<void> {
    const documentDisciplineIds = Array.from(
      new Set(
        dto.documents
          .map(({ sportDisciplineId }) => sportDisciplineId)
          .filter((id): id is string => Boolean(id))
      )
    );

    if (documentDisciplineIds.length === 0) {
      return;
    }

    const selectedDisciplineIdSet = new Set(selectedDisciplineIds);
    const hasUnselectedDocumentDiscipline = documentDisciplineIds.some(
      (id) => !selectedDisciplineIdSet.has(id)
    );

    if (hasUnselectedDocumentDiscipline) {
      throw new BadRequestException(
        "Document sport discipline must be one of the selected disciplines"
      );
    }

    const activeDocumentDisciplines = await tx.sportDiscipline.count({
      where: {
        id: {
          in: documentDisciplineIds
        },
        isActive: true,
        deletedAt: null
      }
    });

    if (activeDocumentDisciplines !== documentDisciplineIds.length) {
      throw new BadRequestException(
        "One or more document sport disciplines are invalid"
      );
    }
  }

  private async reconcileDisciplineApprovals(
    tx: Prisma.TransactionClient,
    coachProfileId: string,
    sportDisciplineIds: string[],
    now: Date
  ): Promise<void> {
    await tx.coachSportDisciplineApproval.updateMany({
      where: {
        coachProfileId,
        sportDisciplineId: {
          notIn: sportDisciplineIds
        },
        deletedAt: null
      },
      data: {
        deletedAt: now
      }
    });

    await Promise.all(
      sportDisciplineIds.map((sportDisciplineId) =>
        tx.coachSportDisciplineApproval.upsert({
          where: {
            coachProfileId_sportDisciplineId: {
              coachProfileId,
              sportDisciplineId
            }
          },
          create: {
            coachProfileId,
            sportDisciplineId,
            status: CoachSportDisciplineApprovalStatus.PENDING_REVIEW
          },
          update: {
            status: CoachSportDisciplineApprovalStatus.PENDING_REVIEW,
            reviewedAt: null,
            reviewedById: null,
            reviewReason: null,
            deletedAt: null
          }
        })
      )
    );
  }

  private async replaceDocuments(
    tx: Prisma.TransactionClient,
    verificationId: string,
    dto: SubmitCoachVerificationDto,
    now: Date
  ): Promise<void> {
    await tx.coachVerificationDocument.updateMany({
      where: {
        verificationId,
        deletedAt: null
      },
      data: {
        deletedAt: now
      }
    });

    await tx.coachVerificationDocument.createMany({
      data: dto.documents.map((document) => ({
        verificationId,
        sportDisciplineId: document.sportDisciplineId,
        type: document.type,
        storageKey: document.storageKey,
        fileName: document.fileName,
        mimeType: document.mimeType,
        uploadedAt: now
      }))
    });
  }
}
