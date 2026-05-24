import {
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { CoachAthleteConnectionStatus, Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { type SafeUser, UsersService } from "../users/users.service";
import type { SubmitAthleteRelationshipSetupDto } from "./dto/submit-athlete-relationship-setup.dto";

const setupConnectionInclude = {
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

type SetupConnectionWithRelations = Prisma.CoachAthleteConnectionGetPayload<{
  include: typeof setupConnectionInclude;
}>;

@Injectable()
export class AthleteRelationshipSetupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService
  ) {}

  async getSetup(user: SafeUser, id: string) {
    const connection = await this.readOwnedPendingSetupConnection(user, id);

    return this.toSetupResponse(connection, null);
  }

  async submitSetup(
    user: SafeUser,
    id: string,
    dto: SubmitAthleteRelationshipSetupDto
  ) {
    const connection = await this.readOwnedPendingSetupConnection(user, id);
    const athleteProfile = await this.usersService.ensureAthleteProfileForUser(
      user.id
    );
    const updatedConnection = await this.prisma.coachAthleteConnection.update({
      where: {
        id: connection.id
      },
      data: {
        status: CoachAthleteConnectionStatus.PENDING_SETUP,
        athleteUserId: connection.athleteUserId ?? user.id,
        athleteProfileId: connection.athleteProfileId ?? athleteProfile?.id
      },
      include: setupConnectionInclude
    });

    if (athleteProfile?.id) {
      await this.prisma.questParticipant.updateMany({
        where: {
          phone: user.mobile,
          deletedAt: null,
          athleteProfileId: null
        },
        data: {
          athleteUserId: user.id,
          athleteProfileId: athleteProfile.id
        }
      });
    }

    return this.toSetupResponse(updatedConnection, {
      goal: dto.goal.trim(),
      experienceLevel: dto.experienceLevel,
      limitations: dto.limitations?.trim() || null,
      notes: dto.notes?.trim() || null,
      persisted: false
    });
  }

  private async readOwnedPendingSetupConnection(user: SafeUser, id: string) {
    this.assertAthlete(user);

    const connection = await this.prisma.coachAthleteConnection.findFirst({
      where: {
        id,
        deletedAt: null,
        OR: [
          {
            athleteUserId: user.id
          },
          {
            phone: user.mobile
          }
        ]
      },
      include: setupConnectionInclude
    });

    if (!connection) {
      throw new NotFoundException("Athlete relationship not found");
    }

    if (connection.status !== CoachAthleteConnectionStatus.PENDING_SETUP) {
      throw new ForbiddenException(
        "Relationship setup is only available for PENDING_SETUP connections"
      );
    }

    return connection;
  }

  private assertAthlete(user: SafeUser) {
    if (user.role !== UserRole.ATHLETE) {
      throw new ForbiddenException("Athlete role is required");
    }
  }

  private toSetupResponse(
    connection: SetupConnectionWithRelations,
    setupData: {
      goal: string;
      experienceLevel: string;
      limitations: string | null;
      notes: string | null;
      persisted: boolean;
    } | null
  ) {
    return {
      id: connection.id,
      status: connection.status,
      localDisplayName: connection.localDisplayName,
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
      },
      setupData
    };
  }
}
