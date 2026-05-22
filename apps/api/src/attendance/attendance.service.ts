import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  AttendanceRecord,
  CoachVerificationStatus,
  Prisma,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { ListCoachAttendanceDto } from "./dto/list-coach-attendance.dto";
import type { MarkAttendanceDto } from "./dto/mark-attendance.dto";

const attendanceSessionInclude = {
  attendanceRecords: {
    orderBy: {
      updatedAt: "desc"
    }
  },
  coachAthleteConnection: true,
  athleteUser: true,
  athleteProfile: true,
  sportDiscipline: true
} satisfies Prisma.TrainingSessionInclude;

type AttendanceSessionWithRelations = Prisma.TrainingSessionGetPayload<{
  include: typeof attendanceSessionInclude;
}>;

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async markForSession(
    user: SafeUser,
    sessionId: string,
    dto: MarkAttendanceDto
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const session = await this.readOwnedSessionOrThrow(
      coachProfile.id,
      sessionId
    );

    if (!session.athleteProfileId) {
      throw new BadRequestException("Session athlete profile is required");
    }

    const now = new Date();
    const attendance = await this.prisma.attendanceRecord.upsert({
      where: {
        sessionId_athleteProfileId: {
          sessionId: session.id,
          athleteProfileId: session.athleteProfileId
        }
      },
      create: {
        sessionId: session.id,
        athleteProfileId: session.athleteProfileId,
        coachProfileId: session.coachProfileId,
        status: dto.status,
        markedByUserId: user.id,
        markedAt: now,
        note: this.normalizeNote(dto.note)
      },
      update: {
        coachProfileId: session.coachProfileId,
        status: dto.status,
        markedByUserId: user.id,
        markedAt: now,
        note: this.normalizeNote(dto.note)
      }
    });

    return this.toSessionAttendanceResponse(session, attendance);
  }

  async getForSession(user: SafeUser, sessionId: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const session = await this.readOwnedSessionOrThrow(
      coachProfile.id,
      sessionId
    );

    if (!session.athleteProfileId) {
      return this.toSessionAttendanceResponse(session, null);
    }

    const attendance = await this.prisma.attendanceRecord.findUnique({
      where: {
        sessionId_athleteProfileId: {
          sessionId: session.id,
          athleteProfileId: session.athleteProfileId
        }
      }
    });

    return this.toSessionAttendanceResponse(session, attendance);
  }

  async listForCoach(user: SafeUser, query: ListCoachAttendanceDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const startsAt = this.buildStartsAtFilter(query);
    const where: Prisma.TrainingSessionWhereInput = {
      coachProfileId: coachProfile.id,
      deletedAt: null,
      ...(startsAt ? { startsAt } : {}),
      ...(query.status
        ? {
            attendanceRecords: {
              some: {
                status: query.status
              }
            }
          }
        : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.trainingSession.findMany({
        where,
        include: attendanceSessionInclude,
        orderBy: {
          startsAt: "asc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.trainingSession.count({ where })
    ]);

    return {
      items: items.map((session) =>
        this.toSessionAttendanceResponse(
          session,
          this.pickAttendanceForSession(session)
        )
      ),
      page,
      limit,
      total
    };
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

  private async readOwnedSessionOrThrow(
    coachProfileId: string,
    sessionId: string
  ) {
    const session = await this.prisma.trainingSession.findFirst({
      where: {
        id: sessionId,
        coachProfileId,
        deletedAt: null
      },
      include: attendanceSessionInclude
    });

    if (!session) {
      throw new NotFoundException("Training session not found");
    }

    return session;
  }

  private buildStartsAtFilter(query: ListCoachAttendanceDto) {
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

  private normalizeNote(note: string | undefined) {
    if (note === undefined) {
      return undefined;
    }

    return note.trim() || null;
  }

  private pickAttendanceForSession(session: AttendanceSessionWithRelations) {
    if (!session.athleteProfileId) {
      return null;
    }

    return (
      session.attendanceRecords.find(
        (attendance) =>
          attendance.sessionId === session.id &&
          attendance.athleteProfileId === session.athleteProfileId
      ) ?? null
    );
  }

  private toSessionAttendanceResponse(
    session: AttendanceSessionWithRelations,
    attendance: AttendanceRecord | null
  ) {
    return {
      session: {
        id: session.id,
        status: session.status,
        startsAt: session.startsAt,
        endsAt: session.endsAt,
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
      },
      attendance: attendance
        ? {
            id: attendance.id,
            status: attendance.status,
            note: attendance.note,
            markedByUserId: attendance.markedByUserId,
            markedAt: attendance.markedAt,
            createdAt: attendance.createdAt,
            updatedAt: attendance.updatedAt
          }
        : null
    };
  }
}
