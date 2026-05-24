import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  AttendanceStatus,
  AccessStatus,
  CalendarEventAccessScope,
  CalendarEventSourceType,
  CalendarEventStatus,
  CoachAthleteConnectionStatus,
  CoachQuestStatus,
  CoachSportDisciplineApprovalStatus,
  CoachVerificationStatus,
  Prisma,
  QuestParticipantPaymentStatus,
  QuestParticipantStatus,
  QuestSessionStatus,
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
import type { MarkQuestSessionAttendanceDto } from "./dto/mark-quest-session-attendance.dto";
import type { UpdateCoachQuestSessionStatusDto } from "./dto/update-coach-quest-session-status.dto";
import type { UpdateCoachSessionStatusDto } from "./dto/update-coach-session-status.dto";

const sessionInclude = {
  coachAthleteConnection: true,
  athleteUser: true,
  athleteProfile: true,
  sportDiscipline: true
} satisfies Prisma.TrainingSessionInclude;

const questSessionInclude = {
  coachQuest: {
    select: {
      id: true,
      title: true,
      status: true,
      visibility: true
    }
  },
  attendances: {
    where: {
      deletedAt: null
    }
  }
} satisfies Prisma.QuestSessionInclude;

const questSessionQuestSelect = {
  id: true,
  coachProfileId: true,
  sportDisciplineId: true,
  status: true,
  title: true,
  visibility: true
} satisfies Prisma.CoachQuestSelect;

const requiredQuestParticipantInclude = {
  athleteUser: {
    select: {
      id: true,
      mobile: true,
      displayName: true
    }
  },
  athleteProfile: {
    select: {
      id: true,
      publicName: true,
      phone: true
    }
  }
} satisfies Prisma.QuestParticipantInclude;

type SessionWithRelations = Prisma.TrainingSessionGetPayload<{
  include: typeof sessionInclude;
}>;

type QuestSessionWithRelations = Prisma.QuestSessionGetPayload<{
  include: typeof questSessionInclude;
}>;

type QuestSessionQuest = Prisma.CoachQuestGetPayload<{
  select: typeof questSessionQuestSelect;
}>;

type QuestSummary = Pick<
  QuestSessionQuest,
  "id" | "title" | "status" | "visibility"
>;

type RequiredQuestParticipant = Prisma.QuestParticipantGetPayload<{
  include: typeof requiredQuestParticipantInclude;
}>;

type QuestSessionAttendanceForResponse =
  QuestSessionWithRelations["attendances"][number];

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

const allowedQuestSessionStatusTransitions: Record<
  QuestSessionStatus,
  readonly QuestSessionStatus[]
> = {
  [QuestSessionStatus.SCHEDULED]: [
    QuestSessionStatus.IN_PROGRESS,
    QuestSessionStatus.CANCELLED
  ],
  [QuestSessionStatus.IN_PROGRESS]: [
    QuestSessionStatus.COMPLETED,
    QuestSessionStatus.CANCELLED
  ],
  [QuestSessionStatus.COMPLETED]: [],
  [QuestSessionStatus.CANCELLED]: []
};

const questOverlapBlockingStatuses = [
  QuestSessionStatus.SCHEDULED,
  QuestSessionStatus.IN_PROGRESS
] satisfies QuestSessionStatus[];

const calendarEventStatusByQuestSessionStatus: Record<
  QuestSessionStatus,
  CalendarEventStatus
> = {
  [QuestSessionStatus.SCHEDULED]: CalendarEventStatus.SCHEDULED,
  [QuestSessionStatus.IN_PROGRESS]: CalendarEventStatus.IN_PROGRESS,
  [QuestSessionStatus.COMPLETED]: CalendarEventStatus.COMPLETED,
  [QuestSessionStatus.CANCELLED]: CalendarEventStatus.CANCELLED
};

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
    const requiredParticipants = await this.readRequiredQuestParticipants(
      quest.id
    );
    const where: Prisma.QuestSessionWhereInput = {
      coachProfileId: coachProfile.id,
      coachQuestId: quest.id,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(startsAt ? { startsAt } : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.questSession.findMany({
        where,
        include: questSessionInclude,
        orderBy: {
          startsAt: "asc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.questSession.count({ where })
    ]);

    return {
      items: items.map((session) =>
        this.toQuestSessionItem(session, quest, requiredParticipants)
      ),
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

    const requiredParticipants = await this.readRequiredQuestParticipants(
      quest.id
    );

    await Promise.all([
      this.assertNoQuestSessionOverlap({
        coachProfileId: coachProfile.id,
        endsAt,
        startsAt
      }),
      this.assertNoLegacyTrainingSessionOverlap({
        coachProfileId: coachProfile.id,
        endsAt,
        participants: requiredParticipants,
        startsAt
      })
    ]);

    const locationText = this.normalizeOptionalText(dto.locationText);
    const addressText = this.normalizeOptionalText(dto.addressText);
    const considerations = this.normalizeOptionalText(
      dto.considerations !== undefined ? dto.considerations : dto.coachNote
    );

    const session = await this.prisma.$transaction(async (tx) => {
      const calendarEvent = await tx.calendarEvent.create({
        data: {
          title: quest.title,
          description: null,
          notes: considerations,
          startsAt,
          endsAt,
          locationText,
          addressText,
          status: this.toCalendarEventStatus(QuestSessionStatus.SCHEDULED),
          accessScope: CalendarEventAccessScope.PARTICIPANTS,
          ownerUserId: user.id,
          coachProfileId: coachProfile.id,
          athleteProfileId: null,
          sourceType: CalendarEventSourceType.QUEST_SESSION,
          sourceId: null
        }
      });

      const createdSession = await tx.questSession.create({
        data: {
          coachQuestId: quest.id,
          coachProfileId: coachProfile.id,
          sportDisciplineId: quest.sportDisciplineId,
          calendarEventId: calendarEvent.id,
          startsAt,
          endsAt,
          locationText,
          addressText,
          considerations,
          status: QuestSessionStatus.SCHEDULED
        },
        include: questSessionInclude
      });

      await tx.calendarEvent.update({
        where: {
          id: calendarEvent.id
        },
        data: {
          sourceId: createdSession.id
        }
      });

      return createdSession;
    });

    return this.toQuestSessionItem(session, quest, requiredParticipants);
  }

  async getByIdForQuest(user: SafeUser, questId: string, sessionId: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);

    await this.assertApprovedDiscipline(
      coachProfile.id,
      quest.sportDisciplineId
    );

    const [session, requiredParticipants] = await Promise.all([
      this.readOwnedQuestSessionOrThrow(coachProfile.id, quest.id, sessionId),
      this.readRequiredQuestParticipants(quest.id)
    ]);

    return this.toQuestSessionDetailResponse(
      session,
      quest,
      requiredParticipants
    );
  }

  async updateStatusForQuest(
    user: SafeUser,
    questId: string,
    sessionId: string,
    dto: UpdateCoachQuestSessionStatusDto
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
    const requiredParticipants = await this.readRequiredQuestParticipants(
      quest.id
    );

    this.assertAllowedQuestSessionStatusTransition(session.status, dto.status);

    if (dto.status === QuestSessionStatus.COMPLETED) {
      this.assertQuestSessionAttendanceComplete(
        session,
        requiredParticipants
      );
    }

    const now = new Date();
    const sessionUpdateData = {
      status: dto.status,
      ...(dto.status === QuestSessionStatus.IN_PROGRESS && !session.startedAt
        ? { startedAt: now }
        : {}),
      ...(dto.status === QuestSessionStatus.COMPLETED && !session.completedAt
        ? { completedAt: now }
        : {}),
      ...(dto.status === QuestSessionStatus.CANCELLED && !session.cancelledAt
        ? { cancelledAt: now }
        : {}),
      ...(dto.status === QuestSessionStatus.CANCELLED &&
      dto.cancellationReason !== undefined
        ? {
            cancellationReason: this.normalizeOptionalText(
              dto.cancellationReason
            )
          }
        : {})
    } satisfies Prisma.QuestSessionUpdateInput;

    const updatedSession = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.questSession.update({
        where: {
          id: session.id
        },
        data: sessionUpdateData,
        include: questSessionInclude
      });

      if (session.calendarEventId) {
        await tx.calendarEvent.update({
          where: {
            id: session.calendarEventId
          },
          data: {
            status: this.toCalendarEventStatus(dto.status)
          }
        });
      }

      return updated;
    });

    return this.toQuestSessionItem(updatedSession, quest, requiredParticipants);
  }

  async getAttendanceForQuestSession(
    user: SafeUser,
    questId: string,
    sessionId: string
  ) {
    return this.getByIdForQuest(user, questId, sessionId);
  }

  async markAttendanceForQuestSession(
    user: SafeUser,
    questId: string,
    sessionId: string,
    questParticipantId: string,
    dto: MarkQuestSessionAttendanceDto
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

    if (
      session.status === QuestSessionStatus.CANCELLED ||
      session.status === QuestSessionStatus.COMPLETED
    ) {
      throw new ForbiddenException("Quest session attendance is locked");
    }

    if (session.status !== QuestSessionStatus.IN_PROGRESS) {
      throw new ForbiddenException(
        "Quest session must be in progress to mark attendance"
      );
    }

    const participant = await this.readRequiredQuestParticipantOrThrow(
      quest.id,
      questParticipantId
    );
    const participantIds = this.readRequiredParticipantIds(participant);
    const now = new Date();

    await this.prisma.questSessionAttendance.upsert({
      where: {
        questSessionId_questParticipantId: {
          questSessionId: session.id,
          questParticipantId: participant.id
        }
      },
      create: {
        questSessionId: session.id,
        questParticipantId: participant.id,
        athleteUserId: participantIds.athleteUserId,
        athleteProfileId: participantIds.athleteProfileId,
        coachProfileId: session.coachProfileId,
        status: dto.status,
        markedByUserId: user.id,
        markedAt: now,
        note: this.normalizeOptionalText(dto.note),
        excusedReason: this.normalizeOptionalText(dto.excusedReason)
      },
      update: {
        athleteUserId: participantIds.athleteUserId,
        athleteProfileId: participantIds.athleteProfileId,
        coachProfileId: session.coachProfileId,
        status: dto.status,
        markedByUserId: user.id,
        markedAt: now,
        note: this.normalizeOptionalText(dto.note),
        excusedReason: this.normalizeOptionalText(dto.excusedReason)
      }
    });

    const [updatedSession, requiredParticipants] = await Promise.all([
      this.readOwnedQuestSessionOrThrow(coachProfile.id, quest.id, session.id),
      this.readRequiredQuestParticipants(quest.id)
    ]);

    return this.toQuestSessionDetailResponse(
      updatedSession,
      quest,
      requiredParticipants
    );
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

  private async readRequiredQuestParticipants(questId: string) {
    return this.prisma.questParticipant.findMany({
      where: this.buildRequiredQuestParticipantWhere(questId),
      include: requiredQuestParticipantInclude,
      orderBy: {
        createdAt: "asc"
      }
    });
  }

  private async readRequiredQuestParticipantOrThrow(
    questId: string,
    participantId: string
  ) {
    const participant = await this.prisma.questParticipant.findFirst({
      where: {
        ...this.buildRequiredQuestParticipantWhere(questId),
        id: participantId
      },
      include: requiredQuestParticipantInclude
    });

    if (!participant) {
      throw new NotFoundException("Quest participant not found");
    }

    return participant;
  }

  private buildRequiredQuestParticipantWhere(
    questId: string
  ): Prisma.QuestParticipantWhereInput {
    return {
      coachQuestId: questId,
      deletedAt: null,
      status: QuestParticipantStatus.ACTIVE,
      paymentStatus: {
        in: [...activeQuestParticipantPaymentStatuses]
      },
      athleteUserId: {
        not: null
      },
      athleteProfileId: {
        not: null
      }
    };
  }

  private buildStartsAtFilter(query: { from?: string; to?: string }) {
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

  private async assertNoQuestSessionOverlap({
    coachProfileId,
    endsAt,
    startsAt
  }: {
    coachProfileId: string;
    endsAt: Date;
    startsAt: Date;
  }) {
    const overlap = await this.prisma.questSession.findFirst({
      where: {
        coachProfileId,
        deletedAt: null,
        status: {
          in: questOverlapBlockingStatuses
        },
        startsAt: {
          lt: endsAt
        },
        endsAt: {
          gt: startsAt
        }
      },
      select: {
        id: true,
        startsAt: true,
        endsAt: true
      }
    });

    if (overlap) {
      throw new ConflictException({
        code: "COACH_HAS_OVERLAPPING_QUEST_SESSION",
        message: "Coach already has a quest session in this time range",
        overlappingSession: {
          id: overlap.id,
          startsAt: overlap.startsAt,
          endsAt: overlap.endsAt
        }
      });
    }
  }

  private async assertNoLegacyTrainingSessionOverlap({
    coachProfileId,
    endsAt,
    participants,
    startsAt
  }: {
    coachProfileId: string;
    endsAt: Date;
    participants: readonly RequiredQuestParticipant[];
    startsAt: Date;
  }) {
    const athleteUserIds = participants
      .map((participant) => participant.athleteUserId)
      .filter((id): id is string => Boolean(id));

    if (!athleteUserIds.length) {
      return;
    }

    const overlap = await this.prisma.trainingSession.findFirst({
      where: {
        coachProfileId,
        deletedAt: null,
        status: {
          in: overlapBlockingStatuses
        },
        athleteUserId: {
          in: athleteUserIds
        },
        startsAt: {
          lt: endsAt
        },
        endsAt: {
          gt: startsAt
        }
      },
      select: {
        startsAt: true,
        endsAt: true,
        athleteUserId: true,
        sportDiscipline: {
          select: {
            nameFa: true
          }
        }
      }
    });

    if (overlap) {
      throw new ConflictException({
        code: "ATHLETE_HAS_OVERLAPPING_SESSION",
        message: "Athlete already has another session in this time range",
        overlappingSession: {
          athleteUserId: overlap.athleteUserId,
          startsAt: overlap.startsAt,
          endsAt: overlap.endsAt,
          sportDisciplineNameFa: overlap.sportDiscipline.nameFa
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
    const session = await this.prisma.questSession.findFirst({
      where: {
        id: sessionId,
        coachProfileId,
        coachQuestId: questId,
        deletedAt: null
      },
      include: questSessionInclude
    });

    if (!session) {
      throw new NotFoundException("Quest session not found");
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

  private assertAllowedQuestSessionStatusTransition(
    currentStatus: QuestSessionStatus,
    nextStatus: QuestSessionStatus
  ) {
    if (!allowedQuestSessionStatusTransitions[currentStatus].includes(nextStatus)) {
      throw new ForbiddenException(
        "Quest session status transition is not allowed"
      );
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

  private toQuestSessionItem(
    session: QuestSessionWithRelations,
    fallbackQuest: QuestSummary,
    requiredParticipants: readonly RequiredQuestParticipant[]
  ) {
    const quest = session.coachQuest ?? fallbackQuest;
    return {
      id: session.id,
      coachQuestId: session.coachQuestId,
      startsAt: session.startsAt,
      endsAt: session.endsAt,
      locationText: session.locationText,
      addressText: session.addressText,
      considerations: session.considerations,
      status: session.status,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
      cancelledAt: session.cancelledAt,
      cancellationReason: session.cancellationReason,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      quest: this.toQuestSummary(quest),
      participantsCount: requiredParticipants.length,
      attendanceSummary: this.buildQuestAttendanceSummary(
        session.attendances,
        requiredParticipants
      )
    };
  }

  private toQuestSessionDetailResponse(
    session: QuestSessionWithRelations,
    quest: QuestSummary,
    requiredParticipants: readonly RequiredQuestParticipant[]
  ) {
    const attendanceByParticipantId = new Map(
      session.attendances.map((attendance) => [
        attendance.questParticipantId,
        attendance
      ])
    );
    const sessionItem = this.toQuestSessionItem(
      session,
      quest,
      requiredParticipants
    );

    return {
      session: sessionItem,
      quest: sessionItem.quest,
      participants: requiredParticipants.map((participant) => {
        const participantIds = this.readRequiredParticipantIds(participant);

        return {
          questParticipantId: participant.id,
          athleteUserId: participantIds.athleteUserId,
          athleteProfileId: participantIds.athleteProfileId,
          displayName: this.readQuestParticipantDisplayName(participant),
          phone: participant.phone,
          profilePhotoUrl: null,
          attendance: this.toQuestSessionAttendanceResponse(
            attendanceByParticipantId.get(participant.id) ?? null
          )
        };
      })
    };
  }

  private toQuestSummary(quest: QuestSummary) {
    return {
      id: quest.id,
      title: quest.title,
      status: quest.status,
      visibility: quest.visibility
    };
  }

  private buildQuestAttendanceSummary(
    attendances: readonly Pick<
      QuestSessionAttendanceForResponse,
      "questParticipantId" | "status"
    >[],
    requiredParticipants: readonly RequiredQuestParticipant[]
  ) {
    const requiredParticipantIds = new Set(
      requiredParticipants.map((participant) => participant.id)
    );
    const summary = {
      total: requiredParticipants.length,
      marked: 0,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
      cancelled: 0,
      isComplete: false
    };

    for (const attendance of attendances) {
      if (!requiredParticipantIds.has(attendance.questParticipantId)) {
        continue;
      }

      summary.marked += 1;

      if (attendance.status === AttendanceStatus.PRESENT) {
        summary.present += 1;
      } else if (attendance.status === AttendanceStatus.ABSENT) {
        summary.absent += 1;
      } else if (attendance.status === AttendanceStatus.LATE) {
        summary.late += 1;
      } else if (attendance.status === AttendanceStatus.EXCUSED) {
        summary.excused += 1;
      } else if (attendance.status === AttendanceStatus.CANCELLED) {
        summary.cancelled += 1;
      }
    }

    summary.isComplete = summary.total > 0 && summary.marked === summary.total;

    return summary;
  }

  private assertQuestSessionAttendanceComplete(
    session: QuestSessionWithRelations,
    requiredParticipants: readonly RequiredQuestParticipant[]
  ) {
    const summary = this.buildQuestAttendanceSummary(
      session.attendances,
      requiredParticipants
    );

    if (!summary.isComplete) {
      throw new ForbiddenException({
        code: "QUEST_SESSION_ATTENDANCE_INCOMPLETE",
        message: "Quest session attendance must be complete before completion",
        attendanceSummary: summary
      });
    }
  }

  private toQuestSessionAttendanceResponse(
    attendance: QuestSessionAttendanceForResponse | null
  ) {
    if (!attendance) {
      return null;
    }

    return {
      id: attendance.id,
      status: attendance.status,
      note: attendance.note,
      excusedReason: attendance.excusedReason,
      markedByUserId: attendance.markedByUserId,
      markedAt: attendance.markedAt,
      verificationStatus: attendance.verificationStatus,
      createdAt: attendance.createdAt,
      updatedAt: attendance.updatedAt
    };
  }

  private readQuestParticipantDisplayName(
    participant: RequiredQuestParticipant
  ) {
    return (
      participant.localDisplayName ||
      participant.athleteProfile?.publicName ||
      participant.athleteUser?.displayName ||
      null
    );
  }

  private readRequiredParticipantIds(participant: RequiredQuestParticipant) {
    if (!participant.athleteUserId || !participant.athleteProfileId) {
      throw new ForbiddenException(
        "Quest participant must be linked to an athlete user and profile"
      );
    }

    return {
      athleteUserId: participant.athleteUserId,
      athleteProfileId: participant.athleteProfileId
    };
  }

  private normalizeOptionalText(value: string | null | undefined) {
    if (value === undefined || value === null) {
      return null;
    }

    return value.trim() || null;
  }

  private toCalendarEventStatus(status: QuestSessionStatus) {
    return calendarEventStatusByQuestSessionStatus[status];
  }
}

