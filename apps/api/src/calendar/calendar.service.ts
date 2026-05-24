import {
  BadRequestException,
  ForbiddenException,
  Injectable
} from "@nestjs/common";
import {
  AttendanceStatus,
  CalendarEventSourceType,
  Prisma,
  QuestParticipantStatus,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { ListCalendarDto } from "./dto/list-calendar.dto";

const calendarEventInclude = {
  questSession: {
    select: {
      id: true,
      coachQuestId: true,
      attendances: {
        where: {
          deletedAt: null
        },
        select: {
          status: true
        }
      },
      coachQuest: {
        select: {
          _count: {
            select: {
              participants: {
                where: {
                  deletedAt: null,
                  status: QuestParticipantStatus.ACTIVE
                }
              }
            }
          }
        }
      }
    }
  }
} satisfies Prisma.CalendarEventInclude;

type CalendarEventWithSource = Prisma.CalendarEventGetPayload<{
  include: typeof calendarEventInclude;
}>;

type CalendarAttendanceSummary = {
  total: number;
  marked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  cancelled: number;
  isComplete: boolean;
};

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async listCoachCalendar(user: SafeUser, query: ListCalendarDto) {
    const coachProfile = await this.readCoachProfile(user);
    const { from, to } = this.readDateRange(query);
    const where: Prisma.CalendarEventWhereInput = {
      coachProfileId: coachProfile.id,
      deletedAt: null,
      startsAt: {
        lt: to
      },
      endsAt: {
        gt: from
      },
      ...(query.status ? { status: query.status } : {}),
      ...(query.sourceType ? { sourceType: query.sourceType } : {}),
      ...(query.questId || query.sessionId
        ? {
            questSession: {
              is: {
                ...(query.questId ? { coachQuestId: query.questId } : {}),
                ...(query.sessionId ? { id: query.sessionId } : {}),
                deletedAt: null
              }
            }
          }
        : {})
    };

    const events = await this.prisma.calendarEvent.findMany({
      where,
      include: calendarEventInclude,
      orderBy: [{ startsAt: "asc" }, { createdAt: "asc" }]
    });

    return {
      items: events.map((event) => this.toCalendarEventResponse(event)),
      from,
      to
    };
  }

  private async readCoachProfile(user: SafeUser) {
    if (user.role !== UserRole.COACH) {
      throw new ForbiddenException("Coach role is required");
    }

    const coachProfile = await this.prisma.coachProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null
      },
      select: {
        id: true
      }
    });

    if (!coachProfile) {
      throw new ForbiddenException("Coach profile is required");
    }

    return coachProfile;
  }

  private readDateRange(query: ListCalendarDto) {
    const from = this.parseDate(query.from, "from is required");
    const to = this.parseDate(query.to, "to is required");

    if (from.getTime() >= to.getTime()) {
      throw new BadRequestException("from must be before to");
    }

    return { from, to };
  }

  private parseDate(value: string | undefined, missingMessage: string) {
    if (!value) {
      throw new BadRequestException(missingMessage);
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException("Invalid date range");
    }

    return date;
  }

  private toCalendarEventResponse(event: CalendarEventWithSource) {
    const questSession =
      event.sourceType === CalendarEventSourceType.QUEST_SESSION
        ? event.questSession
        : null;
    const questId = questSession?.coachQuestId ?? null;
    const sessionId = questSession?.id ?? null;
    const participantCount =
      questSession?.coachQuest._count.participants ?? null;
    const attendanceSummary = questSession
      ? this.buildAttendanceSummary(
          questSession.attendances,
          participantCount ?? 0
        )
      : null;

    return {
      eventId: event.id,
      sourceType: event.sourceType,
      sourceId: event.sourceId,
      questId,
      sessionId,
      title: event.title,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      locationText: event.locationText,
      addressText: event.addressText,
      status: event.status,
      accessScope: event.accessScope,
      participantCount,
      attendanceSummary,
      routeTarget:
        questId && sessionId
          ? {
              kind: "QUEST_SESSION",
              href: `/coach/quests/${questId}/sessions/${sessionId}`
            }
          : {
              kind: "EVENT_DETAIL",
              href: "#"
            }
    };
  }

  private buildAttendanceSummary(
    attendances: readonly { status: AttendanceStatus }[],
    total: number
  ): CalendarAttendanceSummary {
    const summary = {
      total,
      marked: attendances.length,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
      cancelled: 0,
      isComplete: false
    };

    for (const attendance of attendances) {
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
}
