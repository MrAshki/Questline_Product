import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { ListAthleteSessionsDto } from "./dto/list-athlete-sessions.dto";

const athleteSessionInclude = {
  coachAthleteConnection: true,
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
  sportDiscipline: true
} satisfies Prisma.TrainingSessionInclude;

type AthleteSessionWithRelations = Prisma.TrainingSessionGetPayload<{
  include: typeof athleteSessionInclude;
}>;

@Injectable()
export class AthleteSessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: SafeUser, query: ListAthleteSessionsDto) {
    this.assertAthleteRole(user);

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const startsAt = this.buildStartsAtFilter(query);
    const where: Prisma.TrainingSessionWhereInput = {
      deletedAt: null,
      ...this.buildVisibleSessionWhere(user),
      ...(query.status ? { status: query.status } : {}),
      ...(startsAt ? { startsAt } : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.trainingSession.findMany({
        where,
        include: athleteSessionInclude,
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

  async getById(user: SafeUser, id: string) {
    this.assertAthleteRole(user);

    const session = await this.prisma.trainingSession.findFirst({
      where: {
        id,
        deletedAt: null,
        ...this.buildVisibleSessionWhere(user)
      },
      include: athleteSessionInclude
    });

    if (!session) {
      throw new NotFoundException("Training session not found");
    }

    return this.toSessionResponse(session);
  }

  private assertAthleteRole(user: SafeUser) {
    if (user.role !== UserRole.ATHLETE) {
      throw new ForbiddenException("Athlete role is required");
    }
  }

  private buildVisibleSessionWhere(user: SafeUser) {
    return {
      OR: [
        {
          athleteUserId: user.id
        },
        {
          coachAthleteConnection: {
            phone: user.mobile,
            deletedAt: null
          }
        }
      ]
    } satisfies Prisma.TrainingSessionWhereInput;
  }

  private buildStartsAtFilter(query: ListAthleteSessionsDto) {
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

  private toSessionResponse(session: AthleteSessionWithRelations) {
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
      relationship: {
        id: session.coachAthleteConnection.id,
        localDisplayName: session.coachAthleteConnection.localDisplayName,
        status: session.coachAthleteConnection.status,
        accessStatus: session.coachAthleteConnection.accessStatus,
        renewalStatus: session.coachAthleteConnection.renewalStatus
      },
      coach: {
        id: session.coachProfile.id,
        publicName: session.coachProfile.publicName,
        displayName: session.coachProfile.user.displayName
      },
      sportDiscipline: {
        id: session.sportDiscipline.id,
        code: session.sportDiscipline.code,
        nameFa: session.sportDiscipline.nameFa,
        nameEn: session.sportDiscipline.nameEn
      }
    };
  }
}

