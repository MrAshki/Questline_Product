import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  CoachAthleteConnectionStatus,
  CoachSportDisciplineApprovalStatus,
  CoachVerificationStatus,
  Prisma,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { type SafeUser, UsersService } from "../users/users.service";
import type { CreateCoachAthleteDto } from "./dto/create-coach-athlete.dto";
import type { ListCoachAthletesDto } from "./dto/list-coach-athletes.dto";
import type { UpdateCoachAthleteDto } from "./dto/update-coach-athlete.dto";

const activeConnectionStatuses = [
  CoachAthleteConnectionStatus.DRAFT,
  CoachAthleteConnectionStatus.INVITED,
  CoachAthleteConnectionStatus.PENDING_ACCEPTANCE,
  CoachAthleteConnectionStatus.PENDING_SETUP,
  CoachAthleteConnectionStatus.ACTIVE,
  CoachAthleteConnectionStatus.PAUSED
] satisfies CoachAthleteConnectionStatus[];

const connectionInclude = {
  sportDiscipline: true,
  athleteUser: true,
  athleteProfile: true
} satisfies Prisma.CoachAthleteConnectionInclude;

type ConnectionWithRelations = Prisma.CoachAthleteConnectionGetPayload<{
  include: typeof connectionInclude;
}>;

type InviteDelivery = "IN_APP" | "DEV_SMS_LINK";

@Injectable()
export class CoachAthletesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService
  ) {}

  async list(user: SafeUser, query: ListCoachAthletesDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.CoachAthleteConnectionWhereInput = {
      coachProfileId: coachProfile.id,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.sportDisciplineId
        ? { sportDisciplineId: query.sportDisciplineId }
        : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.coachAthleteConnection.findMany({
        where,
        include: connectionInclude,
        orderBy: {
          createdAt: "desc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.coachAthleteConnection.count({ where })
    ]);

    return {
      items: items.map((connection) => this.toConnectionResponse(connection)),
      page,
      limit,
      total
    };
  }

  async create(user: SafeUser, dto: CreateCoachAthleteDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const localDisplayName = dto.localDisplayName.trim();
    const phone = dto.phone.trim();
    const message = dto.message?.trim();

    await this.assertApprovedDiscipline(coachProfile.id, dto.sportDisciplineId);

    const duplicate = await this.prisma.coachAthleteConnection.findFirst({
      where: {
        coachProfileId: coachProfile.id,
        phone,
        sportDisciplineId: dto.sportDisciplineId,
        status: {
          in: activeConnectionStatuses
        },
        deletedAt: null
      },
      select: {
        id: true
      }
    });

    if (duplicate) {
      throw new ConflictException(
        "Pending or active coach-athlete invite already exists"
      );
    }

    const athleteUser = await this.prisma.user.findFirst({
      where: {
        mobile: phone,
        deletedAt: null
      },
      include: {
        athleteProfile: true
      }
    });
    const now = new Date();
    const existingUser = Boolean(athleteUser);
    const athleteProfile =
      athleteUser?.role === UserRole.ATHLETE
        ? await this.usersService.ensureAthleteProfileForUser(athleteUser.id)
        : athleteUser?.athleteProfile?.deletedAt === null
          ? athleteUser.athleteProfile
          : null;
    const delivery: InviteDelivery = existingUser ? "IN_APP" : "DEV_SMS_LINK";
    const status = existingUser
      ? CoachAthleteConnectionStatus.PENDING_ACCEPTANCE
      : CoachAthleteConnectionStatus.INVITED;
    const connection = await this.prisma.coachAthleteConnection.create({
      data: {
        coachProfileId: coachProfile.id,
        athleteUserId: athleteUser?.id,
        athleteProfileId: athleteProfile?.id,
        localDisplayName,
        phone,
        sportDisciplineId: dto.sportDisciplineId,
        status,
        invitedAt: now
      },
      include: connectionInclude
    });
    const registrationLink = !existingUser
      ? `/register?invite=${connection.id}&phone=${encodeURIComponent(phone)}`
      : undefined;
    const devSmsText = registrationLink
      ? this.buildDevSmsText({
          localDisplayName,
          message,
          registrationLink
        })
      : undefined;

    return {
      connection: this.toConnectionResponse(connection),
      existingUser,
      delivery,
      ...(registrationLink ? { registrationLink } : {}),
      ...(devSmsText ? { devSmsText } : {})
    };
  }

  async getById(user: SafeUser, id: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);

    return this.toConnectionResponse(
      await this.readOwnedConnectionOrThrow(coachProfile.id, id)
    );
  }

  async update(user: SafeUser, id: string, dto: UpdateCoachAthleteDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const connection = await this.readOwnedConnectionOrThrow(coachProfile.id, id);
    const isActivating = dto.status === CoachAthleteConnectionStatus.ACTIVE;

    if (
      isActivating &&
      connection.status !== CoachAthleteConnectionStatus.PENDING_SETUP
    ) {
      throw new ForbiddenException(
        "Only pending setup connections can be activated"
      );
    }

    if (
      dto.status &&
      !isActivating &&
      connection.status !== CoachAthleteConnectionStatus.ACTIVE &&
      dto.status !== CoachAthleteConnectionStatus.CANCELLED
    ) {
      throw new ForbiddenException("Pending invite can only be cancelled");
    }

    const shouldEnd =
      dto.status === CoachAthleteConnectionStatus.ENDED ||
      dto.status === CoachAthleteConnectionStatus.CANCELLED;

    const updatedConnection = await this.prisma.coachAthleteConnection.update({
      where: {
        id: connection.id
      },
      data: {
        ...(dto.localDisplayName !== undefined
          ? { localDisplayName: dto.localDisplayName.trim() }
          : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(isActivating && !connection.activatedAt
          ? { activatedAt: new Date() }
          : {}),
        ...(shouldEnd && !connection.endedAt ? { endedAt: new Date() } : {})
      },
      include: connectionInclude
    });

    return this.toConnectionResponse(updatedConnection);
  }

  async delete(user: SafeUser, id: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const connection = await this.readOwnedConnectionOrThrow(coachProfile.id, id);

    await this.prisma.coachAthleteConnection.update({
      where: {
        id: connection.id
      },
      data: {
        deletedAt: new Date()
      }
    });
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

  private async readOwnedConnectionOrThrow(coachProfileId: string, id: string) {
    const connection = await this.prisma.coachAthleteConnection.findFirst({
      where: {
        id,
        coachProfileId,
        deletedAt: null
      },
      include: connectionInclude
    });

    if (!connection) {
      throw new NotFoundException("Coach-athlete connection not found");
    }

    return connection;
  }

  private toConnectionResponse(connection: ConnectionWithRelations) {
    return {
      id: connection.id,
      localDisplayName: connection.localDisplayName,
      phone: connection.phone,
      status: connection.status,
      invitedAt: connection.invitedAt,
      acceptedAt: connection.acceptedAt,
      activatedAt: connection.activatedAt,
      endedAt: connection.endedAt,
      createdAt: connection.createdAt,
      updatedAt: connection.updatedAt,
      sportDiscipline: {
        id: connection.sportDiscipline.id,
        code: connection.sportDiscipline.code,
        nameFa: connection.sportDiscipline.nameFa,
        nameEn: connection.sportDiscipline.nameEn
      },
      athleteUser: connection.athleteUser
        ? {
            id: connection.athleteUser.id,
            mobile: connection.athleteUser.mobile,
            role: connection.athleteUser.role,
            status: connection.athleteUser.status,
            displayName: connection.athleteUser.displayName,
            createdAt: connection.athleteUser.createdAt,
            updatedAt: connection.athleteUser.updatedAt
          }
        : null,
      athleteProfile: connection.athleteProfile
        ? {
            id: connection.athleteProfile.id,
            userId: connection.athleteProfile.userId,
            publicName: connection.athleteProfile.publicName,
            phone: connection.athleteProfile.phone,
            city: connection.athleteProfile.city,
            createdAt: connection.athleteProfile.createdAt,
            updatedAt: connection.athleteProfile.updatedAt
          }
        : null
    };
  }

  private buildDevSmsText({
    localDisplayName,
    message,
    registrationLink
  }: {
    localDisplayName: string;
    message?: string;
    registrationLink: string;
  }) {
    return [
      `دعوت QuestLine برای ${localDisplayName}`,
      message || undefined,
      `برای ثبت‌نام و بررسی دعوت وارد شو: ${registrationLink}`
    ]
      .filter(Boolean)
      .join("\n");
  }
}

