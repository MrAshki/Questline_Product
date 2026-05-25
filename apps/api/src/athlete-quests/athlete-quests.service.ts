import {
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  CoachQuestStatus,
  CoachQuestVisibility,
  Prisma,
  QuestParticipantStatus,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { ListAthleteQuestsDto } from "./dto/list-athlete-quests.dto";

const publicVisibleQuestStatuses = [
  CoachQuestStatus.PUBLISHED,
  CoachQuestStatus.ACTIVE
] satisfies CoachQuestStatus[];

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
      athleteUserId: true,
      athleteProfileId: true,
      phone: true,
      source: true,
      status: true,
      paymentStatus: true,
      invitedAt: true,
      acceptedAt: true,
      activatedAt: true,
      cancelledAt: true
    }
  }
} satisfies Prisma.CoachQuestInclude;

type AthleteQuestWithRelations = Prisma.CoachQuestGetPayload<{
  include: typeof athleteQuestInclude;
}>;

type AthleteQuestParticipant = AthleteQuestWithRelations["participants"][number];

type AthleteQuestIdentity = {
  userId: string;
  mobile: string | null;
  athleteProfileId: string | null;
};

@Injectable()
export class AthleteQuestsService {
  constructor(private readonly prisma: PrismaService) {}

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
            activatedAt: participant.activatedAt,
            cancelledAt: participant.cancelledAt
          }
        : null
    };
  }
}
