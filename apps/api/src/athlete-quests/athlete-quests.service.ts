import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  CoachQuestStatus,
  CoachQuestVisibility,
  Prisma,
  QuestParticipantPaymentStatus,
  QuestParticipantSource,
  QuestParticipantStatus,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { type SafeUser, UsersService } from "../users/users.service";
import type { ListAthleteQuestsDto } from "./dto/list-athlete-quests.dto";

const publicVisibleQuestStatuses: CoachQuestStatus[] = [
  CoachQuestStatus.PUBLISHED,
  CoachQuestStatus.ACTIVE
];

const privateQuestReadableParticipantStatuses: QuestParticipantStatus[] = [
  QuestParticipantStatus.INVITED,
  QuestParticipantStatus.PENDING_PAYMENT,
  QuestParticipantStatus.ACTIVE,
  QuestParticipantStatus.PAUSED,
  QuestParticipantStatus.COMPLETED
];

const athleteQuestInclude = {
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
  sportDiscipline: {
    select: {
      id: true,
      code: true,
      nameFa: true,
      nameEn: true
    }
  },
  participants: {
    where: {
      deletedAt: null,
      status: {
        in: privateQuestReadableParticipantStatuses
      }
    },
    select: {
      id: true,
      coachAthleteConnectionId: true,
      athleteUserId: true,
      athleteProfileId: true,
      phone: true,
      source: true,
      status: true,
      paymentStatus: true,
      invitedAt: true,
      acceptedAt: true,
      termsAcceptedAt: true,
      activatedAt: true,
      cancelledAt: true
    }
  }
} satisfies Prisma.CoachQuestInclude;

type AthleteQuestWithRelations = Prisma.CoachQuestGetPayload<{
  include: typeof athleteQuestInclude;
}>;

type AthleteQuestParticipant = AthleteQuestWithRelations["participants"][number];

const checkoutPaymentInclude = {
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
  coachQuest: {
    select: {
      id: true,
      title: true,
      priceAmount: true,
      currencyCode: true
    }
  },
  questParticipant: {
    select: {
      id: true,
      status: true,
      paymentStatus: true
    }
  }
} satisfies Prisma.PaymentInclude;

type CheckoutPaymentWithRelations = Prisma.PaymentGetPayload<{
  include: typeof checkoutPaymentInclude;
}>;

type AthleteQuestIdentity = {
  userId: string;
  mobile: string | null;
  athleteProfileId: string | null;
};

@Injectable()
export class AthleteQuestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService
  ) {}

  async list(user: SafeUser, query: ListAthleteQuestsDto) {
    this.assertAthlete(user);

    const identity = await this.readAthleteIdentity(user);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.CoachQuestWhereInput = {
      deletedAt: null,
      ...this.buildVisibleQuestWhere(identity),
      ...(query.sportDisciplineId
        ? { sportDisciplineId: query.sportDisciplineId }
        : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.coachQuest.findMany({
        where,
        include: athleteQuestInclude,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.coachQuest.count({ where })
    ]);

    return {
      items: items.map((quest) => this.toQuestResponse(quest, identity)),
      page,
      limit,
      total
    };
  }

  async getById(user: SafeUser, questId: string) {
    this.assertAthlete(user);

    const identity = await this.readAthleteIdentity(user);
    const quest = await this.prisma.coachQuest.findFirst({
      where: {
        id: questId,
        deletedAt: null,
        ...this.buildVisibleQuestWhere(identity)
      },
      include: athleteQuestInclude
    });

    if (!quest) {
      throw new NotFoundException("Quest not found");
    }

    return this.toQuestResponse(quest, identity);
  }

  async acceptTerms(user: SafeUser, questId: string) {
    this.assertAthlete(user);

    const identity = await this.readAthleteIdentity(user);
    const athleteProfile =
      await this.usersService.ensureAthleteProfileForUser(user.id);
    const quest = await this.readVisibleQuestOrThrow(questId, identity);
    const participant = await this.findOrCreateParticipant({
      athleteProfileId: athleteProfile?.id ?? identity.athleteProfileId,
      identity,
      quest,
      user
    });
    const now = new Date();
    const isPaymentRequired = this.isPaymentRequired(quest);

    if (!isPaymentRequired) {
      await this.assertCapacityAvailable(quest, participant.id);
    }

    const updatedParticipant = await this.prisma.questParticipant.update({
      where: {
        id: participant.id
      },
      data: {
        athleteUserId: participant.athleteUserId ?? user.id,
        athleteProfileId:
          participant.athleteProfileId ??
          athleteProfile?.id ??
          identity.athleteProfileId,
        acceptedAt: participant.acceptedAt ?? now,
        termsAcceptedAt: participant.termsAcceptedAt ?? now,
        ...(isPaymentRequired
          ? participant.paymentStatus === QuestParticipantPaymentStatus.PAID
            ? {
                status: QuestParticipantStatus.ACTIVE,
                paymentStatus: QuestParticipantPaymentStatus.PAID,
                activatedAt: participant.activatedAt ?? now
              }
            : {
                status: QuestParticipantStatus.PENDING_PAYMENT,
                paymentStatus: QuestParticipantPaymentStatus.PENDING
              }
          : {
              status: QuestParticipantStatus.ACTIVE,
              paymentStatus: QuestParticipantPaymentStatus.WAIVED,
              activatedAt: participant.activatedAt ?? now
            })
      }
    });

    return this.toTermsResponse({
      checkoutUrl: isPaymentRequired
        ? `/athlete/quests/${quest.id}/checkout`
        : null,
      participant: updatedParticipant,
      paymentRequired: isPaymentRequired,
      quest
    });
  }

  async startCheckout(user: SafeUser, questId: string) {
    this.assertAthlete(user);

    const identity = await this.readAthleteIdentity(user);
    const quest = await this.readVisibleQuestOrThrow(questId, identity);

    if (!this.isPaymentRequired(quest)) {
      throw new BadRequestException("Quest does not require payment");
    }

    const participant = this.findMatchingParticipant(quest, identity);

    if (!participant) {
      throw new NotFoundException("Quest participant not found");
    }

    if (!participant.termsAcceptedAt) {
      throw new ForbiddenException("Quest terms must be accepted before checkout");
    }

    if (!participant.athleteUserId || !participant.athleteProfileId) {
      throw new ForbiddenException("Athlete profile is required before checkout");
    }

    if (participant.paymentStatus === QuestParticipantPaymentStatus.PAID) {
      throw new ConflictException("Quest participant is already paid");
    }

    const amount = quest.priceAmount?.toString();

    if (!amount || amount === "0") {
      throw new BadRequestException("Quest payment amount is invalid");
    }

    const payment =
      (await this.prisma.payment.findFirst({
        where: {
          questParticipantId: participant.id,
          status: "PENDING",
          deletedAt: null
        },
        orderBy: {
          createdAt: "desc"
        },
        include: checkoutPaymentInclude
      })) ??
      (await this.prisma.payment.create({
        data: {
          coachProfileId: quest.coachProfileId,
          athleteUserId: participant.athleteUserId,
          athleteProfileId: participant.athleteProfileId,
          coachAthleteConnectionId: participant.coachAthleteConnectionId,
          coachQuestId: quest.id,
          questParticipantId: participant.id,
          amount,
          currencyCode: quest.currencyCode,
          status: "PENDING"
        },
        include: checkoutPaymentInclude
      }));

    return {
      payment: this.toCheckoutPaymentResponse(payment),
      checkoutUrl: `/athlete/payments/${payment.id}/checkout`
    };
  }

  private assertAthlete(user: SafeUser) {
    if (user.role !== UserRole.ATHLETE) {
      throw new ForbiddenException("Athlete role is required");
    }
  }

  private async readAthleteIdentity(user: SafeUser) {
    const athleteProfile = await this.prisma.athleteProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null
      },
      select: {
        id: true
      }
    });

    return {
      userId: user.id,
      mobile: user.mobile || null,
      athleteProfileId: athleteProfile?.id ?? null
    } satisfies AthleteQuestIdentity;
  }

  private buildVisibleQuestWhere(
    identity: AthleteQuestIdentity
  ): Prisma.CoachQuestWhereInput {
    return {
      OR: [
        {
          visibility: CoachQuestVisibility.PUBLIC,
          status: {
            in: publicVisibleQuestStatuses
          }
        },
        {
          visibility: CoachQuestVisibility.PRIVATE,
          participants: {
            some: this.buildMatchingParticipantWhere(identity)
          }
        }
      ]
    };
  }

  private async readVisibleQuestOrThrow(
    questId: string,
    identity: AthleteQuestIdentity
  ) {
    const quest = await this.prisma.coachQuest.findFirst({
      where: {
        id: questId,
        deletedAt: null,
        ...this.buildVisibleQuestWhere(identity)
      },
      include: athleteQuestInclude
    });

    if (!quest) {
      throw new NotFoundException("Quest not found");
    }

    return quest;
  }

  private buildMatchingParticipantWhere(
    identity: AthleteQuestIdentity
  ): Prisma.QuestParticipantWhereInput {
    return {
      deletedAt: null,
      status: {
        in: privateQuestReadableParticipantStatuses
      },
      OR: [
        {
          athleteUserId: identity.userId
        },
        ...(identity.athleteProfileId
          ? [{ athleteProfileId: identity.athleteProfileId }]
          : []),
        ...(identity.mobile ? [{ phone: identity.mobile }] : [])
      ]
    };
  }

  private findMatchingParticipant(
    quest: AthleteQuestWithRelations,
    identity: AthleteQuestIdentity
  ) {
    return (
      quest.participants.find((participant) =>
        this.isMatchingParticipant(participant, identity)
      ) ?? null
    );
  }

  private async findOrCreateParticipant({
    athleteProfileId,
    identity,
    quest,
    user
  }: {
    athleteProfileId: string | null;
    identity: AthleteQuestIdentity;
    quest: AthleteQuestWithRelations;
    user: SafeUser;
  }) {
    const existingParticipant = this.findMatchingParticipant(quest, identity);

    if (existingParticipant) {
      return existingParticipant;
    }

    if (quest.visibility !== CoachQuestVisibility.PUBLIC) {
      throw new NotFoundException("Quest participant not found");
    }

    if (!publicVisibleQuestStatuses.includes(quest.status)) {
      throw new ForbiddenException("Quest is not open for enrollment");
    }

    await this.assertNoBlockingParticipant(quest.id, user.mobile);

    return this.prisma.questParticipant.create({
      data: {
        coachQuestId: quest.id,
        athleteUserId: user.id,
        athleteProfileId,
        phone: user.mobile,
        localDisplayName: user.displayName,
        source: QuestParticipantSource.PUBLIC_REGISTRATION,
        status: QuestParticipantStatus.INVITED,
        paymentStatus: QuestParticipantPaymentStatus.PENDING,
        invitedAt: new Date()
      }
    });
  }

  private async assertNoBlockingParticipant(questId: string, phone: string) {
    const duplicate = await this.prisma.questParticipant.findFirst({
      where: {
        coachQuestId: questId,
        phone,
        deletedAt: null,
        status: {
          in: privateQuestReadableParticipantStatuses
        }
      },
      select: {
        id: true
      }
    });

    if (duplicate) {
      throw new ConflictException("Quest participant already exists");
    }
  }

  private async assertCapacityAvailable(
    quest: AthleteQuestWithRelations,
    participantId: string
  ) {
    if (quest.capacity === null) {
      return;
    }

    const activeParticipantCount = await this.prisma.questParticipant.count({
      where: {
        coachQuestId: quest.id,
        id: {
          not: participantId
        },
        deletedAt: null,
        status: QuestParticipantStatus.ACTIVE,
        paymentStatus: {
          in: [
            QuestParticipantPaymentStatus.PAID,
            QuestParticipantPaymentStatus.WAIVED
          ]
        }
      }
    });

    if (activeParticipantCount >= quest.capacity) {
      throw new ConflictException("Quest capacity is full");
    }
  }

  private isPaymentRequired(quest: AthleteQuestWithRelations) {
    return Boolean(quest.priceAmount && !quest.priceAmount.equals(0));
  }

  private toTermsResponse({
    checkoutUrl,
    participant,
    paymentRequired,
    quest
  }: {
    checkoutUrl: string | null;
    participant: {
      id: string;
      status: QuestParticipantStatus;
      paymentStatus: QuestParticipantPaymentStatus;
      acceptedAt: Date | null;
      termsAcceptedAt: Date | null;
      activatedAt: Date | null;
    };
    paymentRequired: boolean;
    quest: AthleteQuestWithRelations;
  }) {
    return {
      quest: {
        id: quest.id,
        title: quest.title,
        priceAmount: quest.priceAmount?.toString() ?? null,
        currencyCode: quest.currencyCode
      },
      participant: {
        id: participant.id,
        status: participant.status,
        paymentStatus: participant.paymentStatus,
        acceptedAt: participant.acceptedAt,
        termsAcceptedAt: participant.termsAcceptedAt,
        activatedAt: participant.activatedAt
      },
      paymentRequired,
      checkoutUrl
    };
  }

  private toCheckoutPaymentResponse(payment: CheckoutPaymentWithRelations) {
    return {
      id: payment.id,
      amount: payment.amount.toString(),
      currencyCode: payment.currencyCode,
      status: payment.status,
      dueAt: payment.dueAt,
      settledAt: payment.settledAt,
      statusUpdatedAt: payment.statusUpdatedAt,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
      coach: {
        id: payment.coachProfile.id,
        publicName: payment.coachProfile.publicName,
        displayName: payment.coachProfile.user.displayName
      },
      athleteUser: payment.athleteUser,
      athleteProfile: payment.athleteProfile,
      quest: payment.coachQuest
        ? {
            id: payment.coachQuest.id,
            title: payment.coachQuest.title,
            priceAmount: payment.coachQuest.priceAmount?.toString() ?? null,
            currencyCode: payment.coachQuest.currencyCode
          }
        : null,
      questParticipant: payment.questParticipant
    };
  }

  private isMatchingParticipant(
    participant: AthleteQuestParticipant,
    identity: AthleteQuestIdentity
  ) {
    if (!privateQuestReadableParticipantStatuses.includes(participant.status)) {
      return false;
    }

    return (
      participant.athleteUserId === identity.userId ||
      (Boolean(identity.athleteProfileId) &&
        participant.athleteProfileId === identity.athleteProfileId) ||
      (Boolean(identity.mobile) && participant.phone === identity.mobile)
    );
  }

  private toQuestResponse(
    quest: AthleteQuestWithRelations,
    identity: AthleteQuestIdentity
  ) {
    const participant = this.findMatchingParticipant(quest, identity);

    return {
      id: quest.id,
      title: quest.title,
      summary: quest.summary,
      description: quest.description,
      visibility: quest.visibility,
      status: quest.status,
      startsAt: quest.startsAt,
      endsAt: quest.endsAt,
      capacity: quest.capacity,
      priceAmount: quest.priceAmount?.toString() ?? null,
      currencyCode: quest.currencyCode,
      sportDiscipline: {
        id: quest.sportDiscipline.id,
        code: quest.sportDiscipline.code,
        nameFa: quest.sportDiscipline.nameFa,
        nameEn: quest.sportDiscipline.nameEn
      },
      coach: {
        id: quest.coachProfile.id,
        publicName: quest.coachProfile.publicName,
        displayName: quest.coachProfile.user.displayName
      },
      participant: participant
        ? {
            id: participant.id,
            status: participant.status,
            paymentStatus: participant.paymentStatus,
            source: participant.source,
            invitedAt: participant.invitedAt,
            acceptedAt: participant.acceptedAt,
            termsAcceptedAt: participant.termsAcceptedAt,
            activatedAt: participant.activatedAt,
            cancelledAt: participant.cancelledAt
          }
        : null
    };
  }
}
