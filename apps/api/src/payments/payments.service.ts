import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  CoachVerificationStatus,
  PaymentStatus,
  Prisma,
  QuestParticipantPaymentStatus,
  QuestParticipantStatus,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { CreatePaymentDto } from "./dto/create-payment.dto";
import type { ListPaymentsDto } from "./dto/list-payments.dto";
import {
  PlaceholderPaymentResult,
  type PlaceholderPaymentResultDto
} from "./dto/placeholder-payment-result.dto";
import type { UpdatePaymentStatusDto } from "./dto/update-payment-status.dto";

const paymentInclude = {
  coachProfile: {
    select: {
      id: true,
      publicName: true,
      user: {
        select: {
          displayName: true
        }
      }
    }
  },
  athleteUser: {
    select: {
      id: true,
      displayName: true
    }
  },
  athleteProfile: {
    select: {
      id: true,
      userId: true,
      publicName: true
    }
  },
  coachAthleteConnection: {
    select: {
      id: true,
      localDisplayName: true,
      status: true,
      accessStatus: true,
      renewalStatus: true,
      sportDisciplineId: true,
      sportDiscipline: {
        select: {
          id: true,
          code: true,
          nameFa: true,
          nameEn: true
        }
      }
    }
  },
  coachQuest: {
    select: {
      id: true,
      title: true,
      status: true,
      visibility: true,
      priceAmount: true,
      currencyCode: true,
      startsAt: true,
      endsAt: true,
      sportDiscipline: {
        select: {
          id: true,
          code: true,
          nameFa: true,
          nameEn: true
        }
      }
    }
  },
  questParticipant: {
    select: {
      id: true,
      coachQuestId: true,
      coachAthleteConnectionId: true,
      athleteUserId: true,
      athleteProfileId: true,
      localDisplayName: true,
      source: true,
      status: true,
      paymentStatus: true,
      acceptedAt: true,
      termsAcceptedAt: true
    }
  }
} satisfies Prisma.PaymentInclude;

type PaymentWithRelations = Prisma.PaymentGetPayload<{
  include: typeof paymentInclude;
}>;

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async createForCoach(user: SafeUser, dto: CreatePaymentDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);

    this.assertSinglePaymentTarget(dto);

    const data = await this.buildCreatePaymentData(coachProfile.id, dto);
    const payment = await this.prisma.payment.create({
      data,
      include: paymentInclude
    });

    return this.toPaymentResponse(payment);
  }

  async listForCoach(user: SafeUser, query: ListPaymentsDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const createdAt = this.buildCreatedAtFilter(query);
    const where: Prisma.PaymentWhereInput = {
      coachProfileId: coachProfile.id,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.coachAthleteConnectionId
        ? { coachAthleteConnectionId: query.coachAthleteConnectionId }
        : {}),
      ...(query.coachQuestId ? { coachQuestId: query.coachQuestId } : {}),
      ...(query.questParticipantId
        ? { questParticipantId: query.questParticipantId }
        : {}),
      ...(createdAt ? { createdAt } : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        include: paymentInclude,
        orderBy: {
          createdAt: "desc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.payment.count({ where })
    ]);

    return {
      items: items.map((payment) => this.toPaymentResponse(payment)),
      page,
      limit,
      total
    };
  }

  async listForAthlete(user: SafeUser, query: ListPaymentsDto) {
    this.assertAthlete(user);

    const athleteProfileId = await this.readAthleteProfileId(user);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const createdAt = this.buildCreatedAtFilter(query);
    const where: Prisma.PaymentWhereInput = {
      deletedAt: null,
      ...this.buildAthletePaymentWhere(user, athleteProfileId),
      ...(query.status ? { status: query.status } : {}),
      ...(query.coachAthleteConnectionId
        ? { coachAthleteConnectionId: query.coachAthleteConnectionId }
        : {}),
      ...(query.coachQuestId ? { coachQuestId: query.coachQuestId } : {}),
      ...(query.questParticipantId
        ? { questParticipantId: query.questParticipantId }
        : {}),
      ...(createdAt ? { createdAt } : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        include: paymentInclude,
        orderBy: {
          createdAt: "desc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.payment.count({ where })
    ]);

    return {
      items: items.map((payment) => this.toPaymentResponse(payment)),
      page,
      limit,
      total
    };
  }

  async getById(user: SafeUser, id: string) {
    if (user.role === UserRole.COACH) {
      const coachProfile = await this.readApprovedCoachProfile(user);

      return this.toPaymentResponse(
        await this.readOwnedCoachPaymentOrThrow(coachProfile.id, id)
      );
    }

    if (user.role === UserRole.ATHLETE) {
      const athleteProfileId = await this.readAthleteProfileId(user);

      return this.toPaymentResponse(
        await this.readOwnedAthletePaymentOrThrow(user, athleteProfileId, id)
      );
    }

    throw new NotFoundException("Payment not found");
  }

  async updateStatusForCoach(
    user: SafeUser,
    id: string,
    dto: UpdatePaymentStatusDto
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const payment = await this.readOwnedCoachPaymentOrThrow(coachProfile.id, id);
    const now = new Date();

    const updatedPayment = await this.prisma.$transaction(async (tx) => {
      await this.syncQuestParticipantForPaymentStatus(tx, payment, dto.status, now);

      return tx.payment.update({
        where: {
          id: payment.id
        },
        data: {
          status: dto.status,
          statusUpdatedAt: now,
          ...(dto.note !== undefined ? { note: this.normalizeNote(dto.note) } : {}),
          ...(dto.status === PaymentStatus.PAID && !payment.settledAt
            ? { settledAt: now }
            : {}),
          ...(dto.status === PaymentStatus.CANCELLED && !payment.cancelledAt
            ? { cancelledAt: now }
            : {})
        },
        include: paymentInclude
      });
    });

    return this.toPaymentResponse(updatedPayment);
  }

  async applyPlaceholderResult(
    user: SafeUser,
    id: string,
    dto: PlaceholderPaymentResultDto
  ) {
    this.assertAthlete(user);

    const athleteProfileId = await this.readAthleteProfileId(user);
    const payment = await this.readOwnedAthletePaymentOrThrow(
      user,
      athleteProfileId,
      id
    );

    if (!payment.questParticipantId || !payment.questParticipant) {
      throw new BadRequestException("Payment is not linked to a quest participant");
    }

    if (payment.status === PaymentStatus.PAID) {
      return this.toPaymentResponse(payment);
    }

    if (
      payment.status !== PaymentStatus.PENDING &&
      payment.status !== PaymentStatus.FAILED
    ) {
      throw new ForbiddenException(
        "Placeholder result can only be applied to pending or failed payments"
      );
    }

    const now = new Date();
    const nextStatus =
      dto.result === PlaceholderPaymentResult.SUCCESS
        ? PaymentStatus.PAID
        : PaymentStatus.FAILED;

    const updatedPayment = await this.prisma.$transaction(async (tx) => {
      await this.syncQuestParticipantForPaymentStatus(
        tx,
        payment,
        nextStatus,
        now
      );

      return tx.payment.update({
        where: {
          id: payment.id
        },
        data: {
          status: nextStatus,
          statusUpdatedAt: now,
          ...(nextStatus === PaymentStatus.PAID ? { settledAt: now } : {})
        },
        include: paymentInclude
      });
    });

    return this.toPaymentResponse(updatedPayment);
  }

  private async buildCreatePaymentData(
    coachProfileId: string,
    dto: CreatePaymentDto
  ): Promise<Prisma.PaymentUncheckedCreateInput> {
    const baseData = {
      coachProfileId,
      amount: dto.amount.trim(),
      currencyCode: dto.currencyCode?.trim() ?? "IRR",
      dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined,
      note: this.normalizeNote(dto.note)
    } satisfies Pick<
      Prisma.PaymentUncheckedCreateInput,
      "amount" | "coachProfileId" | "currencyCode" | "dueAt" | "note"
    >;

    if (dto.coachAthleteConnectionId) {
      const connection = await this.prisma.coachAthleteConnection.findFirst({
        where: {
          id: dto.coachAthleteConnectionId,
          coachProfileId,
          deletedAt: null
        },
        select: {
          id: true,
          athleteUserId: true,
          athleteProfileId: true
        }
      });

      if (!connection) {
        throw new NotFoundException("Coach-athlete connection not found");
      }

      return {
        ...baseData,
        coachAthleteConnectionId: connection.id,
        athleteUserId: connection.athleteUserId,
        athleteProfileId: connection.athleteProfileId
      };
    }

    if (dto.questParticipantId) {
      const participant = await this.prisma.questParticipant.findFirst({
        where: {
          id: dto.questParticipantId,
          deletedAt: null,
          coachQuest: {
            coachProfileId,
            deletedAt: null
          }
        },
        select: {
          id: true,
          coachAthleteConnectionId: true,
          athleteUserId: true,
          athleteProfileId: true,
          coachQuest: {
            select: {
              id: true
            }
          }
        }
      });

      if (!participant) {
        throw new NotFoundException("Quest participant not found");
      }

      return {
        ...baseData,
        coachAthleteConnectionId: participant.coachAthleteConnectionId,
        coachQuestId: participant.coachQuest.id,
        questParticipantId: participant.id,
        athleteUserId: participant.athleteUserId,
        athleteProfileId: participant.athleteProfileId
      };
    }

    throw new BadRequestException("Payment target is required");
  }

  private assertSinglePaymentTarget(dto: CreatePaymentDto) {
    const targetCount =
      Number(Boolean(dto.coachAthleteConnectionId)) +
      Number(Boolean(dto.questParticipantId));

    if (targetCount !== 1) {
      throw new BadRequestException(
        "Exactly one payment target must be provided"
      );
    }
  }

  private async readOwnedCoachPaymentOrThrow(
    coachProfileId: string,
    id: string
  ) {
    const payment = await this.prisma.payment.findFirst({
      where: {
        id,
        coachProfileId,
        deletedAt: null
      },
      include: paymentInclude
    });

    if (!payment) {
      throw new NotFoundException("Payment not found");
    }

    return payment;
  }

  private async readOwnedAthletePaymentOrThrow(
    user: SafeUser,
    athleteProfileId: string | null,
    id: string
  ) {
    const payment = await this.prisma.payment.findFirst({
      where: {
        id,
        deletedAt: null,
        ...this.buildAthletePaymentWhere(user, athleteProfileId)
      },
      include: paymentInclude
    });

    if (!payment) {
      throw new NotFoundException("Payment not found");
    }

    return payment;
  }

  private async readApprovedCoachProfile(user: SafeUser) {
    if (user.role !== UserRole.COACH) {
      throw new ForbiddenException("Coach role is required");
    }

    const coachProfile = await this.prisma.coachProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null
      },
      include: {
        verification: true
      }
    });

    if (!coachProfile) {
      throw new ForbiddenException("Coach profile is required");
    }

    if (
      coachProfile.verification?.status !== CoachVerificationStatus.APPROVED ||
      coachProfile.verification.deletedAt
    ) {
      throw new ForbiddenException("Approved coach verification is required");
    }

    return coachProfile;
  }

  private async syncQuestParticipantForPaymentStatus(
    tx: Prisma.TransactionClient,
    payment: PaymentWithRelations,
    status: PaymentStatus,
    now: Date
  ) {
    if (!payment.questParticipantId) {
      return;
    }

    if (status === PaymentStatus.PAID) {
      if (!payment.questParticipant?.termsAcceptedAt) {
        throw new ForbiddenException(
          "Quest terms must be accepted before payment can activate the participant"
        );
      }

      if (!payment.athleteUserId || !payment.athleteProfileId) {
        throw new ForbiddenException(
          "Athlete user and profile are required before activation"
        );
      }

      await this.assertQuestCapacityAvailable(tx, payment, payment.questParticipantId);
      await tx.questParticipant.update({
        where: {
          id: payment.questParticipantId
        },
        data: {
          athleteUserId: payment.athleteUserId,
          athleteProfileId: payment.athleteProfileId,
          status: QuestParticipantStatus.ACTIVE,
          paymentStatus: QuestParticipantPaymentStatus.PAID,
          acceptedAt: payment.questParticipant?.acceptedAt ?? now,
          activatedAt: now,
          cancelledAt: null
        }
      });
      return;
    }

    if (status === PaymentStatus.CANCELLED) {
      await tx.questParticipant.update({
        where: {
          id: payment.questParticipantId
        },
        data: {
          status: QuestParticipantStatus.CANCELLED,
          paymentStatus: QuestParticipantPaymentStatus.CANCELLED,
          cancelledAt: now
        }
      });
      return;
    }

    if (
      status === PaymentStatus.FAILED ||
      status === PaymentStatus.OVERDUE ||
      status === PaymentStatus.REFUNDED
    ) {
      await tx.questParticipant.update({
        where: {
          id: payment.questParticipantId
        },
        data: {
          status: QuestParticipantStatus.PENDING_PAYMENT,
          paymentStatus: QuestParticipantPaymentStatus.PENDING
        }
      });
    }
  }

  private async assertQuestCapacityAvailable(
    tx: Prisma.TransactionClient,
    payment: PaymentWithRelations,
    participantId: string
  ) {
    const quest = payment.coachQuestId
      ? await tx.coachQuest.findFirst({
          where: {
            id: payment.coachQuestId,
            deletedAt: null
          },
          select: {
            id: true,
            capacity: true
          }
        })
      : null;

    if (!quest || quest.capacity === null) {
      return;
    }

    const activeParticipantCount = await tx.questParticipant.count({
      where: {
        coachQuestId: quest.id,
        id: {
          not: participantId
        },
        status: QuestParticipantStatus.ACTIVE,
        paymentStatus: {
          in: [
            QuestParticipantPaymentStatus.PAID,
            QuestParticipantPaymentStatus.WAIVED
          ]
        },
        deletedAt: null
      }
    });

    if (activeParticipantCount >= quest.capacity) {
      throw new BadRequestException("Quest capacity is full");
    }
  }

  private assertAthlete(user: SafeUser) {
    if (user.role !== UserRole.ATHLETE) {
      throw new ForbiddenException("Athlete role is required");
    }
  }

  private async readAthleteProfileId(user: SafeUser) {
    const athleteProfile = await this.prisma.athleteProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null
      },
      select: {
        id: true
      }
    });

    return athleteProfile?.id ?? null;
  }

  private buildAthletePaymentWhere(
    user: SafeUser,
    athleteProfileId: string | null
  ): Prisma.PaymentWhereInput {
    const paymentOr: Prisma.PaymentWhereInput[] = [
      {
        athleteUserId: user.id
      },
      {
        coachAthleteConnection: {
          is: {
            deletedAt: null,
            OR: this.buildAthleteConnectionIdentityWhere(
              user,
              athleteProfileId
            )
          }
        }
      },
      {
        questParticipant: {
          is: {
            deletedAt: null,
            OR: this.buildQuestParticipantIdentityWhere(
              user,
              athleteProfileId
            )
          }
        }
      }
    ];

    if (athleteProfileId) {
      paymentOr.push({
        athleteProfileId
      });
    }

    return {
      OR: paymentOr
    };
  }

  private buildAthleteConnectionIdentityWhere(
    user: SafeUser,
    athleteProfileId: string | null
  ): Prisma.CoachAthleteConnectionWhereInput[] {
    const where: Prisma.CoachAthleteConnectionWhereInput[] = [
      {
        athleteUserId: user.id
      },
      {
        phone: user.mobile
      }
    ];

    if (athleteProfileId) {
      where.push({
        athleteProfileId
      });
    }

    return where;
  }

  private buildQuestParticipantIdentityWhere(
    user: SafeUser,
    athleteProfileId: string | null
  ): Prisma.QuestParticipantWhereInput[] {
    const where: Prisma.QuestParticipantWhereInput[] = [
      {
        athleteUserId: user.id
      },
      {
        phone: user.mobile
      }
    ];

    if (athleteProfileId) {
      where.push({
        athleteProfileId
      });
    }

    return where;
  }

  private buildCreatedAtFilter(query: ListPaymentsDto) {
    const from = query.from ? new Date(query.from) : undefined;
    const to = query.to ? new Date(query.to) : undefined;

    if (from && to && from.getTime() > to.getTime()) {
      throw new BadRequestException("from must be before to");
    }

    if (!from && !to) {
      return undefined;
    }

    return {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {})
    } satisfies Prisma.DateTimeFilter;
  }

  private normalizeNote(note: string | undefined) {
    return note?.trim() || null;
  }

  private toPaymentResponse(payment: PaymentWithRelations) {
    return {
      id: payment.id,
      coachProfileId: payment.coachProfileId,
      athleteUserId: payment.athleteUserId,
      athleteProfileId: payment.athleteProfileId,
      coachAthleteConnectionId: payment.coachAthleteConnectionId,
      coachQuestId: payment.coachQuestId,
      questParticipantId: payment.questParticipantId,
      amount: payment.amount.toString(),
      currencyCode: payment.currencyCode,
      status: payment.status,
      dueAt: payment.dueAt,
      settledAt: payment.settledAt,
      cancelledAt: payment.cancelledAt,
      statusUpdatedAt: payment.statusUpdatedAt,
      note: payment.note,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
      coach: {
        id: payment.coachProfile.id,
        publicName: payment.coachProfile.publicName,
        displayName: payment.coachProfile.user.displayName
      },
      athleteUser: payment.athleteUser
        ? {
            id: payment.athleteUser.id,
            displayName: payment.athleteUser.displayName
          }
        : null,
      athleteProfile: payment.athleteProfile
        ? {
            id: payment.athleteProfile.id,
            userId: payment.athleteProfile.userId,
            publicName: payment.athleteProfile.publicName
          }
        : null,
      relationship: payment.coachAthleteConnection
        ? {
            id: payment.coachAthleteConnection.id,
            localDisplayName:
              payment.coachAthleteConnection.localDisplayName,
            status: payment.coachAthleteConnection.status,
            accessStatus: payment.coachAthleteConnection.accessStatus,
            renewalStatus: payment.coachAthleteConnection.renewalStatus,
            sportDisciplineId:
              payment.coachAthleteConnection.sportDisciplineId,
            sportDiscipline: payment.coachAthleteConnection.sportDiscipline
          }
        : null,
      quest: payment.coachQuest
        ? {
            id: payment.coachQuest.id,
            title: payment.coachQuest.title,
            status: payment.coachQuest.status,
            visibility: payment.coachQuest.visibility,
            priceAmount: payment.coachQuest.priceAmount?.toString() ?? null,
            currencyCode: payment.coachQuest.currencyCode,
            startsAt: payment.coachQuest.startsAt,
            endsAt: payment.coachQuest.endsAt,
            sportDiscipline: payment.coachQuest.sportDiscipline
          }
        : null,
      questParticipant: payment.questParticipant
        ? {
            id: payment.questParticipant.id,
            coachQuestId: payment.questParticipant.coachQuestId,
            coachAthleteConnectionId:
              payment.questParticipant.coachAthleteConnectionId,
            athleteUserId: payment.questParticipant.athleteUserId,
            athleteProfileId: payment.questParticipant.athleteProfileId,
            localDisplayName: payment.questParticipant.localDisplayName,
            source: payment.questParticipant.source,
            status: payment.questParticipant.status,
            paymentStatus: payment.questParticipant.paymentStatus,
            acceptedAt: payment.questParticipant.acceptedAt,
            termsAcceptedAt: payment.questParticipant.termsAcceptedAt
          }
        : null
    };
  }
}
