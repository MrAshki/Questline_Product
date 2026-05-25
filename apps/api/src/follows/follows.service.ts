import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  FollowStatus,
  Prisma,
  ProfileVisibility,
  UserRole,
  UserStatus
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";

const followSelect = {
  id: true,
  status: true,
  requestedAt: true,
  acceptedAt: true,
  rejectedAt: true,
  cancelledAt: true,
  followerUser: {
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      athleteProfile: {
        select: {
          id: true,
          publicName: true,
          city: true
        }
      }
    }
  },
  targetUser: {
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      coachProfile: {
        select: {
          id: true,
          publicName: true,
          city: true
        }
      }
    }
  }
} satisfies Prisma.FollowSelect;

type FollowRecord = Prisma.FollowGetPayload<{
  select: typeof followSelect;
}>;

type FollowStatusCounts = Partial<Record<FollowStatus, number>>;

@Injectable()
export class FollowsService {
  constructor(private readonly prisma: PrismaService) {}

  async requestFollow(user: SafeUser, targetUserId: string) {
    this.assertAthlete(user);

    if (user.id === targetUserId) {
      throw new BadRequestException("Cannot follow yourself");
    }

    const [athleteProfile, targetUser] = await Promise.all([
      this.prisma.athleteProfile.findFirst({
        where: {
          userId: user.id,
          deletedAt: null
        },
        select: {
          id: true
        }
      }),
      this.prisma.user.findFirst({
        where: {
          id: targetUserId,
          role: UserRole.COACH,
          status: UserStatus.ACTIVE,
          deletedAt: null
        },
        select: {
          id: true,
          profileVisibility: true,
          coachProfile: {
            select: {
              id: true,
              deletedAt: true
            }
          }
        }
      })
    ]);

    if (!athleteProfile) {
      throw new ForbiddenException("Athlete profile is required");
    }

    const coachProfile = targetUser?.coachProfile;

    if (!targetUser || !coachProfile || coachProfile.deletedAt) {
      throw new NotFoundException("Target coach not found");
    }

    const nextStatus =
      targetUser.profileVisibility === ProfileVisibility.PUBLIC
        ? FollowStatus.ACCEPTED
        : FollowStatus.PENDING;
    const existingFollow = await this.prisma.follow.findUnique({
      where: {
        followerUserId_targetUserId: {
          followerUserId: user.id,
          targetUserId
        }
      },
      select: {
        id: true,
        status: true
      }
    });

    if (
      existingFollow?.status === FollowStatus.ACCEPTED ||
      existingFollow?.status === FollowStatus.PENDING
    ) {
      return this.readFollowOrThrow(existingFollow.id);
    }

    if (existingFollow?.status === FollowStatus.BLOCKED) {
      throw new ForbiddenException("Follow is blocked");
    }

    const now = new Date();
    const data = this.buildRequestData({
      athleteProfileId: athleteProfile.id,
      coachProfileId: coachProfile.id,
      now,
      status: nextStatus,
      targetUserId,
      userId: user.id
    });
    const follow = existingFollow
      ? await this.prisma.follow.update({
          where: {
            id: existingFollow.id
          },
          data,
          select: {
            id: true
          }
        })
      : await this.prisma.follow.create({
          data,
          select: {
            id: true
          }
        });

    return this.readFollowOrThrow(follow.id);
  }

  async acceptFollow(user: SafeUser, id: string) {
    this.assertCoach(user);

    const follow = await this.readTargetFollowOrThrow(user.id, id);

    if (follow.status !== FollowStatus.PENDING) {
      throw new ForbiddenException("Only pending follows can be accepted");
    }

    await this.prisma.follow.update({
      where: {
        id: follow.id
      },
      data: {
        status: FollowStatus.ACCEPTED,
        acceptedAt: new Date(),
        rejectedAt: null,
        cancelledAt: null,
        blockedAt: null
      }
    });

    return this.readFollowOrThrow(follow.id);
  }

  async rejectFollow(user: SafeUser, id: string) {
    this.assertCoach(user);

    const follow = await this.readTargetFollowOrThrow(user.id, id);

    if (follow.status !== FollowStatus.PENDING) {
      throw new ForbiddenException("Only pending follows can be rejected");
    }

    await this.prisma.follow.update({
      where: {
        id: follow.id
      },
      data: {
        status: FollowStatus.REJECTED,
        rejectedAt: new Date()
      }
    });

    return this.readFollowOrThrow(follow.id);
  }

  async deleteFollow(user: SafeUser, id: string) {
    const follow = await this.prisma.follow.findFirst({
      where: {
        id,
        followerUserId: user.id,
        deletedAt: null
      },
      select: {
        id: true,
        status: true
      }
    });

    if (!follow) {
      throw new NotFoundException("Follow not found");
    }

    if (follow.status === FollowStatus.BLOCKED) {
      throw new ForbiddenException("Blocked follows cannot be deleted");
    }

    if (follow.status !== FollowStatus.CANCELLED) {
      await this.prisma.follow.update({
        where: {
          id: follow.id
        },
        data: {
          status: FollowStatus.CANCELLED,
          cancelledAt: new Date()
        }
      });
    }

    return this.readFollowOrThrow(follow.id);
  }

  async listFollowing(user: SafeUser, status?: FollowStatus) {
    const safeStatus = this.readStatusOrDefault(status, FollowStatus.ACCEPTED);
    const items = await this.prisma.follow.findMany({
      where: {
        followerUserId: user.id,
        status: safeStatus,
        deletedAt: null
      },
      select: followSelect,
      orderBy: {
        createdAt: "desc"
      }
    });

    return {
      items: items.map((follow) => this.toFollowResponse(follow))
    };
  }

  async listFollowers(user: SafeUser, status?: FollowStatus) {
    const defaultStatus =
      user.role === UserRole.COACH ? FollowStatus.PENDING : FollowStatus.ACCEPTED;
    const safeStatus = this.readStatusOrDefault(status, defaultStatus);
    const items = await this.prisma.follow.findMany({
      where: {
        targetUserId: user.id,
        status: safeStatus,
        deletedAt: null
      },
      select: followSelect,
      orderBy: {
        createdAt: "desc"
      }
    });

    return {
      items: items.map((follow) => this.toFollowResponse(follow))
    };
  }

  async getFollowSummary(user: SafeUser) {
    const [followingCounts, followerCounts] = await Promise.all([
      this.readCountsByStatus({
        followerUserId: user.id
      }),
      this.readCountsByStatus({
        targetUserId: user.id
      })
    ]);

    return {
      followingAccepted: followingCounts[FollowStatus.ACCEPTED] ?? 0,
      followingPending: followingCounts[FollowStatus.PENDING] ?? 0,
      followersAccepted: followerCounts[FollowStatus.ACCEPTED] ?? 0,
      followersPending: followerCounts[FollowStatus.PENDING] ?? 0
    };
  }

  async readAcceptedFollowedCoachProfileIds(
    athleteUserId: string
  ): Promise<string[]> {
    const follows = await this.prisma.follow.findMany({
      where: {
        followerUserId: athleteUserId,
        status: FollowStatus.ACCEPTED,
        deletedAt: null,
        targetCoachProfileId: {
          not: null
        }
      },
      select: {
        targetCoachProfileId: true
      }
    });

    return follows
      .map((follow) => follow.targetCoachProfileId)
      .filter((id): id is string => Boolean(id));
  }

  private buildRequestData({
    athleteProfileId,
    coachProfileId,
    now,
    status,
    targetUserId,
    userId
  }: {
    athleteProfileId: string;
    coachProfileId: string;
    now: Date;
    status: FollowStatus;
    targetUserId: string;
    userId: string;
  }): Prisma.FollowUncheckedCreateInput & Prisma.FollowUncheckedUpdateInput {
    return {
      followerUserId: userId,
      targetUserId,
      followerAthleteProfileId: athleteProfileId,
      targetCoachProfileId: coachProfileId,
      status,
      requestedAt: now,
      acceptedAt: status === FollowStatus.ACCEPTED ? now : null,
      rejectedAt: null,
      cancelledAt: null,
      blockedAt: null,
      deletedAt: null
    };
  }

  private async readTargetFollowOrThrow(targetUserId: string, id: string) {
    const follow = await this.prisma.follow.findFirst({
      where: {
        id,
        targetUserId,
        deletedAt: null
      },
      select: {
        id: true,
        status: true
      }
    });

    if (!follow) {
      throw new NotFoundException("Follow not found");
    }

    return follow;
  }

  private async readFollowOrThrow(id: string) {
    const follow = await this.prisma.follow.findFirst({
      where: {
        id,
        deletedAt: null
      },
      select: followSelect
    });

    if (!follow) {
      throw new NotFoundException("Follow not found");
    }

    return this.toFollowResponse(follow);
  }

  private async readCountsByStatus(
    where: Pick<Prisma.FollowWhereInput, "followerUserId" | "targetUserId">
  ): Promise<FollowStatusCounts> {
    const rows = await this.prisma.follow.groupBy({
      by: ["status"],
      where: {
        ...where,
        deletedAt: null
      },
      _count: {
        _all: true
      }
    });

    return rows.reduce<FollowStatusCounts>((counts, row) => {
      counts[row.status] = row._count._all;

      return counts;
    }, {});
  }

  private readStatusOrDefault(
    status: FollowStatus | undefined,
    defaultStatus: FollowStatus
  ) {
    if (!status) {
      return defaultStatus;
    }

    if (!Object.values(FollowStatus).includes(status)) {
      throw new BadRequestException("Invalid follow status");
    }

    return status;
  }

  private toFollowResponse(follow: FollowRecord) {
    return {
      id: follow.id,
      status: follow.status,
      requestedAt: follow.requestedAt,
      acceptedAt: follow.acceptedAt,
      rejectedAt: follow.rejectedAt,
      cancelledAt: follow.cancelledAt,
      follower: {
        userId: follow.followerUser.id,
        displayName: follow.followerUser.displayName,
        avatarUrl: follow.followerUser.avatarUrl,
        athleteProfileId: follow.followerUser.athleteProfile?.id ?? null,
        publicName: follow.followerUser.athleteProfile?.publicName ?? null,
        city: follow.followerUser.athleteProfile?.city ?? null
      },
      target: {
        userId: follow.targetUser.id,
        displayName: follow.targetUser.displayName,
        avatarUrl: follow.targetUser.avatarUrl,
        coachProfileId: follow.targetUser.coachProfile?.id ?? null,
        publicName: follow.targetUser.coachProfile?.publicName ?? null,
        city: follow.targetUser.coachProfile?.city ?? null
      }
    };
  }

  private assertAthlete(user: SafeUser) {
    if (user.role !== UserRole.ATHLETE) {
      throw new ForbiddenException("Athlete role is required");
    }
  }

  private assertCoach(user: SafeUser) {
    if (user.role !== UserRole.COACH) {
      throw new ForbiddenException("Coach role is required");
    }
  }
}
