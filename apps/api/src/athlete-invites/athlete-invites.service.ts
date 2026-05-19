import {
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { CoachAthleteConnectionStatus, Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import {
  AthleteInviteDecision,
  type RespondAthleteInviteDto
} from "./dto/respond-athlete-invite.dto";

const athleteInviteInclude = {
  coachProfile: {
    include: {
      user: {
        select: {
          displayName: true
        }
      }
    }
  },
  sportDiscipline: true
} satisfies Prisma.CoachAthleteConnectionInclude;

type AthleteInviteWithRelations = Prisma.CoachAthleteConnectionGetPayload<{
  include: typeof athleteInviteInclude;
}>;

@Injectable()
export class AthleteInvitesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: SafeUser) {
    this.assertAthlete(user);

    const items = await this.prisma.coachAthleteConnection.findMany({
      where: this.buildOwnedInviteWhere(user),
      include: athleteInviteInclude,
      orderBy: {
        createdAt: "desc"
      }
    });

    return {
      items: items.map((connection) => this.toInviteResponse(connection))
    };
  }

  async respond(user: SafeUser, id: string, dto: RespondAthleteInviteDto) {
    this.assertAthlete(user);

    const connection = await this.prisma.coachAthleteConnection.findFirst({
      where: {
        ...this.buildOwnedInviteWhere(user),
        id
      },
      include: athleteInviteInclude
    });

    if (!connection) {
      throw new NotFoundException("Athlete invite not found");
    }

    if (
      connection.status !== CoachAthleteConnectionStatus.INVITED &&
      connection.status !== CoachAthleteConnectionStatus.PENDING_ACCEPTANCE
    ) {
      throw new ForbiddenException("Invite cannot be changed in this status");
    }

    const athleteProfile = await this.prisma.athleteProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null
      },
      select: {
        id: true
      }
    });
    const updatedConnection =
      await this.prisma.coachAthleteConnection.update({
        where: {
          id: connection.id
        },
        data:
          dto.decision === AthleteInviteDecision.ACCEPTED
            ? {
                status: CoachAthleteConnectionStatus.PENDING_SETUP,
                athleteUserId: connection.athleteUserId ?? user.id,
                athleteProfileId:
                  connection.athleteProfileId ?? athleteProfile?.id,
                acceptedAt: connection.acceptedAt ?? new Date()
              }
            : {
                status: CoachAthleteConnectionStatus.REJECTED,
                endedAt: connection.endedAt ?? new Date()
              },
        include: athleteInviteInclude
      });

    return this.toInviteResponse(updatedConnection);
  }

  private assertAthlete(user: SafeUser) {
    if (user.role !== UserRole.ATHLETE) {
      throw new ForbiddenException("Athlete role is required");
    }
  }

  private buildOwnedInviteWhere(
    user: SafeUser
  ): Prisma.CoachAthleteConnectionWhereInput {
    return {
      deletedAt: null,
      OR: [
        {
          phone: user.mobile
        },
        {
          athleteUserId: user.id
        }
      ]
    };
  }

  private toInviteResponse(connection: AthleteInviteWithRelations) {
    return {
      id: connection.id,
      localDisplayName: connection.localDisplayName,
      status: connection.status,
      invitedAt: connection.invitedAt,
      acceptedAt: connection.acceptedAt,
      endedAt: connection.endedAt,
      createdAt: connection.createdAt,
      updatedAt: connection.updatedAt,
      coach: {
        id: connection.coachProfile.id,
        publicName: connection.coachProfile.publicName,
        displayName: connection.coachProfile.user.displayName
      },
      sportDiscipline: {
        id: connection.sportDiscipline.id,
        code: connection.sportDiscipline.code,
        nameFa: connection.sportDiscipline.nameFa,
        nameEn: connection.sportDiscipline.nameEn
      }
    };
  }
}
