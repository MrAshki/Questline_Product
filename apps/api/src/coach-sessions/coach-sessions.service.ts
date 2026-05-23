import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  AccessStatus,
  CoachAthleteConnectionStatus,
  CoachQuestStatus,
  CoachSportDisciplineApprovalStatus,
  CoachVerificationStatus,
  Prisma,
  QuestParticipantPaymentStatus,
  QuestParticipantStatus,
  RenewalStatus,
  SessionStatus,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { CreateCoachQuestSessionDto } from "./dto/create-coach-quest-session.dto";
import type { CreateCoachSessionDto } from "./dto/create-coach-session.dto";
import type { ListCoachQuestSessionsDto } from "./dto/list-coach-quest-sessions.dto";
import type { ListCoachSessionsDto } from "./dto/list-coach-sessions.dto";
import type { UpdateCoachSessionStatusDto } from "./dto/update-coach-session-status.dto";

const sessionInclude = {
  coachAthleteConnection: true,
  athleteUser: true,
  athleteProfile: true,
  sportDiscipline: true
} satisfies Prisma.TrainingSessionInclude;

const questSessionInclude = {
  ...sessionInclude,
  coachQuest: {
    select: {
      id: true,
      title: true,
      status: true,
      visibility: true
    }
  }
} satisfies Prisma.TrainingSessionInclude;

const questSessionQuestSelect = {
  id: true,
  coachProfileId: true,
  sportDisciplineId: true,
  status: true,
  title: true,
  visibility: true
} satisfies Prisma.CoachQuestSelect;

const questSessionParticipantSelect = {
  id: true,
  status: true,
  paymentStatus: true,
  coachAthleteConnectionId: true,
  athleteUserId: true,
  athleteProfileId: true,
  coachAthleteConnection: true
} satisfies Prisma.QuestParticipantSelect;

type SessionWithRelations = Prisma.TrainingSessionGetPayload<{
  include: typeof sessionInclude;
}>;

type QuestSessionWithRelations = Prisma.TrainingSessionGetPayload<{
  include: typeof questSessionInclude;
}>;

type QuestSessionQuest = Prisma.CoachQuestGetPayload<{
  select: typeof questSessionQuestSelect;
}>;

type QuestSessionParticipant = Prisma.QuestParticipantGetPayload<{
  select: typeof questSessionParticipantSelect;
}>;

type SessionEligibleConnection = {
  status: CoachAthleteConnectionStatus;
  accessStatus: AccessStatus;
  renewalStatus: RenewalStatus;
};

const allowedStatusTransitions: Record<SessionStatus, readonly SessionStatus[]> = {
  [SessionStatus.SCHEDULED]: [
    SessionStatus.IN_PROGRESS,
    SessionStatus.CANCELLED,
    SessionStatus.NO_SHOW
  ],
  [SessionStatus.IN_PROGRESS]: [
    SessionStatus.COMPLETED,
    SessionStatus.CANCELLED
  ],
  [SessionStatus.COMPLETED]: [],
  [SessionStatus.CANCELLED]: [],
  [SessionStatus.NO_SHOW]: []
};

const overlapBlockingStatuses = [
  SessionStatus.SCHEDULED,
  SessionStatus.IN_PROGRESS
] satisfies SessionStatus[];

const activeQuestParticipantPaymentStatuses: readonly QuestParticipantPaymentStatus[] = [
  QuestParticipantPaymentStatus.PAID,
  QuestParticipantPaymentStatus.WAIVED
] as const;

const questStatusesClosedForNewSessions: readonly CoachQuestStatus[] = [
  CoachQuestStatus.CANCELLED,
  CoachQuestStatus.CLOSED,
  CoachQuestStatus.COMPLETED
] as const;

@Injectable()
export class CoachSessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: SafeUser, query: ListCoachSessionsDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const startsAt = this.buildStartsAtFilter(query);
    const where: Prisma.TrainingSessionWhereInput = {
      coachProfileId: coachProfile.id,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.relationshipId
        ? { coachAthleteConnectionId: query.relationshipId }
        : {}),
      ...(startsAt ? { startsAt } : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.trainingSession.findMany({
        where,
        include: sessionInclude,
        orderBy: {
          startsAt: "asc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.trainingSession.count({ where })
    ]);

    return {
      items: items.map((session) => this.toSessionResponse(session)),
      page,
      limit,
      total
    };
  }

  async create(user: SafeUser, dto: CreateCoachSessionDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);

    this.assertValidSessionTime(startsAt, endsAt);

    const connection = await this.prisma.coachAthleteConnection.findFirst({
      where: {
        id: dto.coachAthleteConnectionId,
        coachProfileId: coachProfile.id,
        deletedAt: null
      }
    });

    if (!connection) {
      throw new NotFoundException("Coach-athlete connection not found");
    }

    this.assertConnectionCanReceiveSessions(connection);
    await this.assertNoSessionOverlap({
      athleteUserId: connection.athleteUserId,
      coachAthleteConnectionId: connection.id,
      endsAt,
      phone: connection.phone,
      startsAt
    });

    const session = await this.prisma.trainingSession.create({
      data: {
        coachProfileId: coachProfile.id,
        coachAthleteConnectionId: connection.id,
        athleteUserId: connection.athleteUserId,
        athleteProfileId: connection.athleteProfileId,
        sportDisciplineId: connection.sportDisciplineId,
        startsAt,
        endsAt,
        coachNote: dto.coachNote?.trim() || undefined,
        status: SessionStatus.SCHEDULED
      },
      include: sessionInclude
    });

    return this.toSessionResponse(session);
  }

  async getById(user: SafeUser, id: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);

    return this.toSessionResponse(
      await this.readOwnedSessionOrThrow(coachProfile.id, id)
    );
  }

  async updateStatus(
    user: SafeUser,
    id: string,
    dto: UpdateCoachSessionStatusDto
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const session = await this.readOwnedSessionOrThrow(coachProfile.id, id);

    this.assertAllowedStatusTransition(session.status, dto.status);

    const now = new Date();
    const updatedSession = await this.prisma.trainingSession.update({
      where: {
        id: session.id
      },
      data: {
        status: dto.status,
        ...(dto.status === SessionStatus.COMPLETED && !session.completedAt
          ? { completedAt: now }
          : {}),
        ...(dto.status === SessionStatus.CANCELLED && !session.cancelledAt
          ? { cancelledAt: now }
          : {}),
        ...(dto.status === SessionStatus.CANCELLED &&
        dto.cancellationReason !== undefined
          ? { cancellationReason: dto.cancellationReason.trim() || null }
          : {})
      },
      include: sessionInclude
    });

    return this.toSessionResponse(updatedSession);
  }

  async listForQuest(
    user: SafeUser,
    questId: string,
    query: ListCoachQuestSessionsDto
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);

    await this.assertApprovedDiscipline(
      coachProfile.id,
      quest.sportDisciplineId
    );

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const startsAt = this.buildStartsAtFilter(query);
    const where: Prisma.TrainingSessionWhereInput = {
      coachProfileId: coachProfile.id,
      coachQuestId: quest.id,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(startsAt ? { startsAt } : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.trainingSession.findMany({
        where,
        include: questSessionInclude,
        orderBy: {
          startsAt: "asc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.trainingSession.count({ where })
    ]);

    return {
      items: items.map((session) => this.toQuestSessionResponse(session)),
      page,
      limit,
      total
    };
  }

  async createForQuest(
    user: SafeUser,
    questId: string,
    dto: CreateCoachQuestSessionDto
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);

    this.assertQuestCanReceiveSessions(quest);
    await this.assertApprovedDiscipline(
      coachProfile.id,
      quest.sportDisciplineId
    );
    this.assertValidSessionTime(startsAt, endsAt);

    const participants = await this.prisma.questParticipant.findMany({
      where: {
        coachQuestId: quest.id,
        deletedAt: null,
        status: QuestParticipantStatus.ACTIVE,
        paymentStatus: {
          in: [...activeQuestParticipantPaymentStatuses]
        }
      },
      select: questSessionParticipantSelect
    });

    if (!participants.length) {
      throw new BadRequestException(
        "برای ساخت جلسه، حداقل یک ورزشکار فعال لازم است."
      );
    }

    const sessionInputs = participants.map((participant) => {
      const connection = this.readEligibleQuestParticipantConnection(
        participant,
        coachProfile.id,
        quest.sportDisciplineId
      );
      const athleteUserId =
        connection.athleteUserId ?? participant.athleteUserId;
      const athleteProfileId =
        connection.athleteProfileId ?? participant.athleteProfileId;

      if (!athleteUserId || !athleteProfileId) {
        throw new ForbiddenException(
          "Quest participant must be linked to an athlete user and profile"
        );
      }

      return {
        connection,
        athleteUserId,
        athleteProfileId
      };
    });

    await Promise.all(
      sessionInputs.map(({ athleteUserId, connection }) =>
        this.assertNoSessionOverlap({
          athleteUserId,
          coachAthleteConnectionId: connection.id,
          endsAt,
          phone: connection.phone,
          startsAt
        })
      )
    );

    const sessions = await this.prisma.$transaction(
      sessionInputs.map(({ athleteProfileId, athleteUserId, connection }) =>
        this.prisma.trainingSession.create({
          data: {
            coachProfileId: coachProfile.id,
            coachAthleteConnectionId: connection.id,
            coachQuestId: quest.id,
            athleteUserId,
            athleteProfileId,
            sportDisciplineId: quest.sportDisciplineId,
            startsAt,
            endsAt,
            coachNote: dto.coachNote?.trim() || undefined,
            status: SessionStatus.SCHEDULED
          },
          include: questSessionInclude
        })
      )
    );

    return {
      items: sessions.map((session) => this.toQuestSessionResponse(session)),
      createdCount: sessions.length
    };
  }

  async getByIdForQuest(user: SafeUser, questId: string, sessionId: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);

    await this.assertApprovedDiscipline(
      coachProfile.id,
      quest.sportDisciplineId
    );

    return this.toQuestSessionResponse(
      await this.readOwnedQuestSessionOrThrow(
        coachProfile.id,
        quest.id,
        sessionId
      )
    );
  }

  async updateStatusForQuest(
    user: SafeUser,
    questId: string,
    sessionId: string,
    dto: UpdateCoachSessionStatusDto
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);

    await this.assertApprovedDiscipline(
      coachProfile.id,
      quest.sportDisciplineId
    );

    const session = await this.readOwnedQuestSessionOrThrow(
      coachProfile.id,
      quest.id,
      sessionId
    );

    this.assertAllowedStatusTransition(session.status, dto.status);

    const now = new Date();
    const updatedSession = await this.prisma.trainingSession.update({
      where: {
        id: session.id
      },
      data: {
        status: dto.status,
        ...(dto.status === SessionStatus.COMPLETED && !session.completedAt
          ? { completedAt: now }
          : {}),
        ...(dto.status === SessionStatus.CANCELLED && !session.cancelledAt
          ? { cancelledAt: now }
          : {}),
        ...(dto.status === SessionStatus.CANCELLED &&
        dto.cancellationReason !== undefined
          ? { cancellationReason: dto.cancellationReason.trim() || null }
          : {})
      },
      include: questSessionInclude
    });

    return this.toQuestSessionResponse(updatedSession);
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

  private async readOwnedQuestOrThrow(
    coachProfileId: string,
    questId: string
  ) {
    const quest = await this.prisma.coachQuest.findFirst({
      where: {
        id: questId,
        coachProfileId,
        deletedAt: null
      },
      select: questSessionQuestSelect
    });

    if (!quest) {
      throw new NotFoundException("Quest not found");
    }

    return quest;
  }

  private async assertApprovedDiscipline(
    coachProfileId: string,
    sportDisciplineId: string
  ) {
    const [sportDiscipline, approval] = await Promise.all([
      this.prisma.sportDiscipline.findFirst({
        where: {
          id: sportDisciplineId,
          isActive: true,
          deletedAt: null
        },
        select: {
          id: true
        }
      }),
      this.prisma.coachSportDisciplineApproval.findFirst({
        where: {
          coachProfileId,
          sportDisciplineId,
          status: CoachSportDisciplineApprovalStatus.APPROVED,
          deletedAt: null
        },
        select: {
          id: true
        }
      })
    ]);

    if (!sportDiscipline) {
      throw new NotFoundException("Sport discipline not found");
    }

    if (!approval) {
      throw new ForbiddenException("Coach is not approved for this discipline");
    }
  }

  private assertQuestCanReceiveSessions(quest: QuestSessionQuest) {
    if (questStatusesClosedForNewSessions.includes(quest.status)) {
      throw new ForbiddenException(
        "Quest cannot receive new sessions in this status"
      );
    }
  }

  private readEligibleQuestParticipantConnection(
    participant: QuestSessionParticipant,
    coachProfileId: string,
    sportDisciplineId: string
  ) {
    if (participant.status !== QuestParticipantStatus.ACTIVE) {
      throw new ForbiddenException("Quest participant must be active");
    }

    if (
      !activeQuestParticipantPaymentStatuses.includes(participant.paymentStatus)
    ) {
      throw new ForbiddenException(
        "Quest participant payment must be paid or waived"
      );
    }

    if (!participant.coachAthleteConnectionId) {
      throw new ForbiddenException(
        "Quest participant must have an active relationship"
      );
    }

    const connection = participant.coachAthleteConnection;

    if (!connection) {
      throw new ForbiddenException(
        "Quest participant must have an active relationship"
      );
    }

    if (connection.deletedAt) {
      throw new ForbiddenException(
        "Quest participant must have an active relationship"
      );
    }

    if (connection.coachProfileId !== coachProfileId) {
      throw new ForbiddenException("Relationship must belong to coach");
    }

    if (connection.sportDisciplineId !== sportDisciplineId) {
      throw new ForbiddenException(
        "Relationship discipline must match quest discipline"
      );
    }

    this.assertConnectionCanReceiveSessions(connection);

    return connection;
  }

  private buildStartsAtFilter(query: ListCoachSessionsDto) {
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
    };
  }

  private assertValidSessionTime(startsAt: Date, endsAt: Date) {
    if (startsAt.getTime() >= endsAt.getTime()) {
      throw new BadRequestException("startsAt must be before endsAt");
    }
  }

  private assertConnectionCanReceiveSessions(connection: SessionEligibleConnection) {
    if (connection.status !== CoachAthleteConnectionStatus.ACTIVE) {
      throw new ForbiddenException("Relationship must be active");
    }

    if (connection.accessStatus !== AccessStatus.ACTIVE) {
      throw new ForbiddenException("Relationship access must be active");
    }

    if (
      connection.renewalStatus === RenewalStatus.RENEWAL_REQUIRED ||
      connection.renewalStatus === RenewalStatus.ENDED
    ) {
      throw new ForbiddenException("Relationship renewal is required");
    }
  }

  private async assertNoSessionOverlap({
    athleteUserId,
    coachAthleteConnectionId,
    endsAt,
    phone,
    startsAt
  }: {
    athleteUserId: string | null;
    coachAthleteConnectionId: string;
    endsAt: Date;
    phone: string;
    startsAt: Date;
  }) {
    const overlapWhere = {
      deletedAt: null,
      status: {
        in: overlapBlockingStatuses
      },
      startsAt: {
        lt: endsAt
      },
      endsAt: {
        gt: startsAt
      }
    } satisfies Prisma.TrainingSessionWhereInput;

    const relationshipOverlap = await this.prisma.trainingSession.findFirst({
      where: {
        ...overlapWhere,
        coachAthleteConnectionId
      },
      select: {
        id: true
      }
    });

    if (relationshipOverlap) {
      throw new ConflictException(
        "Relationship already has a session in this time range"
      );
    }

    const athleteOverlap = await this.prisma.trainingSession.findFirst({
      where: {
        ...overlapWhere,
        coachAthleteConnectionId: {
          not: coachAthleteConnectionId
        },
        ...(athleteUserId
          ? { athleteUserId }
          : {
              coachAthleteConnection: {
                phone
              }
            })
      },
      select: {
        startsAt: true,
        endsAt: true,
        sportDiscipline: {
          select: {
            nameFa: true
          }
        }
      }
    });

    if (athleteOverlap) {
      throw new ConflictException({
        code: "ATHLETE_HAS_OVERLAPPING_SESSION",
        message: "Athlete already has another session in this time range",
        overlappingSession: {
          startsAt: athleteOverlap.startsAt,
          endsAt: athleteOverlap.endsAt,
          sportDisciplineNameFa: athleteOverlap.sportDiscipline.nameFa
        }
      });
    }
  }

  private async readOwnedSessionOrThrow(coachProfileId: string, id: string) {
    const session = await this.prisma.trainingSession.findFirst({
      where: {
        id,
        coachProfileId,
        deletedAt: null
      },
      include: sessionInclude
    });

    if (!session) {
      throw new NotFoundException("Training session not found");
    }

    return session;
  }

  private async readOwnedQuestSessionOrThrow(
    coachProfileId: string,
    questId: string,
    sessionId: string
  ) {
    const session = await this.prisma.trainingSession.findFirst({
      where: {
        id: sessionId,
        coachProfileId,
        coachQuestId: questId,
        deletedAt: null
      },
      include: questSessionInclude
    });

    if (!session) {
      throw new NotFoundException("Training session not found");
    }

    return session;
  }

  private assertAllowedStatusTransition(
    currentStatus: SessionStatus,
    nextStatus: SessionStatus
  ) {
    if (!allowedStatusTransitions[currentStatus].includes(nextStatus)) {
      throw new ForbiddenException("Session status transition is not allowed");
    }
  }

  private toSessionResponse(session: SessionWithRelations) {
    return {
      id: session.id,
      status: session.status,
      startsAt: session.startsAt,
      endsAt: session.endsAt,
      coachNote: session.coachNote,
      cancellationReason: session.cancellationReason,
      completedAt: session.completedAt,
      cancelledAt: session.cancelledAt,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      athleteUserId: session.athleteUserId,
      athleteProfileId: session.athleteProfileId,
      relationship: {
        id: session.coachAthleteConnection.id,
        localDisplayName: session.coachAthleteConnection.localDisplayName,
        phone: session.coachAthleteConnection.phone,
        status: session.coachAthleteConnection.status,
        accessStatus: session.coachAthleteConnection.accessStatus,
        renewalStatus: session.coachAthleteConnection.renewalStatus
      },
      athlete: {
        userId: session.athleteUserId,
        profileId: session.athleteProfileId,
        displayName: session.athleteUser?.displayName ?? null,
        publicName: session.athleteProfile?.publicName ?? null
      },
      sportDiscipline: {
        id: session.sportDiscipline.id,
        code: session.sportDiscipline.code,
        nameFa: session.sportDiscipline.nameFa,
        nameEn: session.sportDiscipline.nameEn
      }
    };
  }

  private toQuestSessionResponse(session: QuestSessionWithRelations) {
    const quest = session.coachQuest;

    if (!quest) {
      throw new NotFoundException("Quest not found");
    }

    return {
      ...this.toSessionResponse(session),
      quest: {
        id: quest.id,
        title: quest.title,
        status: quest.status,
        visibility: quest.visibility
      }
    };
  }
}

