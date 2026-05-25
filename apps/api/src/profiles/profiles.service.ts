import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { FollowStatus, Prisma, ProfileVisibility, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
import type { UpdateOwnAthleteProfileDto } from "./dto/update-own-athlete-profile.dto";
import type { UpdateOwnCoachProfileDto } from "./dto/update-own-coach-profile.dto";
import type { UpdateProfileVisibilityDto } from "./dto/update-profile-visibility.dto";

type VisibilityLevel = "OWNER" | "PUBLIC" | "PRIVATE_PREVIEW";

const profilePreviewUserSelect = {
  id: true,
  role: true,
  displayName: true,
  profileVisibility: true,
  coachProfile: {
    select: {
      id: true,
      publicName: true,
      city: true,
      deletedAt: true
    }
  },
  athleteProfile: {
    select: {
      id: true,
      publicName: true,
      city: true,
      deletedAt: true
    }
  }
} satisfies Prisma.UserSelect;

const coachProfileSelect = {
  id: true,
  publicName: true,
  bio: true,
  city: true,
  deletedAt: true,
  user: {
    select: {
      id: true,
      role: true,
      displayName: true,
      avatarUrl: true,
      profileVisibility: true,
      deletedAt: true
    }
  }
} satisfies Prisma.CoachProfileSelect;

const athleteProfileSelect = {
  id: true,
  publicName: true,
  city: true,
  deletedAt: true,
  user: {
    select: {
      id: true,
      role: true,
      displayName: true,
      avatarUrl: true,
      profileVisibility: true,
      deletedAt: true
    }
  }
} satisfies Prisma.AthleteProfileSelect;

type ProfilePreviewUser = Prisma.UserGetPayload<{
  select: typeof profilePreviewUserSelect;
}>;

type CoachProfileRecord = Prisma.CoachProfileGetPayload<{
  select: typeof coachProfileSelect;
}>;

type AthleteProfileRecord = Prisma.AthleteProfileGetPayload<{
  select: typeof athleteProfileSelect;
}>;

type ViewerFollow = {
  id: string;
  status: FollowStatus;
} | null;

type IncomingFollowRequest = {
  id: string;
  status: FollowStatus;
  direction: "INCOMING";
} | null;

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async updateProfileVisibility(
    user: SafeUser,
    dto: UpdateProfileVisibilityDto
  ) {
    const updatedUser = await this.prisma.user.update({
      where: {
        id: user.id
      },
      data: {
        profileVisibility: dto.visibility
      },
      select: {
        profileVisibility: true
      }
    });

    return {
      profileVisibility: updatedUser.profileVisibility
    };
  }

  async getProfilePreview(user: SafeUser, targetUserId: string) {
    const targetUser = await this.prisma.user.findFirst({
      where: {
        id: targetUserId,
        deletedAt: null
      },
      select: profilePreviewUserSelect
    });

    if (!targetUser) {
      throw new NotFoundException("User profile not found");
    }

    return this.toProfilePreviewResponse(targetUser, user.id);
  }

  async getCoachProfile(user: SafeUser, coachProfileId: string) {
    const coachProfile = await this.prisma.coachProfile.findFirst({
      where: {
        id: coachProfileId,
        deletedAt: null,
        user: {
          deletedAt: null
        }
      },
      select: coachProfileSelect
    });

    if (!coachProfile) {
      throw new NotFoundException("Coach profile not found");
    }

    const viewerFollow = await this.readViewerFollow(
      user,
      coachProfile.user.id
    );

    return this.toCoachProfileResponse(coachProfile, user.id, viewerFollow);
  }

  async getCoachAthleteProfilePreview(
    user: SafeUser,
    athleteProfileId: string
  ) {
    if (user.role !== UserRole.COACH) {
      throw new ForbiddenException("Coach role is required");
    }

    const athleteProfile = await this.prisma.athleteProfile.findFirst({
      where: {
        id: athleteProfileId,
        deletedAt: null,
        user: {
          role: UserRole.ATHLETE,
          deletedAt: null
        }
      },
      select: athleteProfileSelect
    });

    if (!athleteProfile) {
      throw new NotFoundException("Athlete profile not found");
    }

    const viewerFollowRequest = await this.readIncomingFollowRequest(
      athleteProfile.user.id,
      user.id
    );

    return this.toCoachAthleteProfilePreviewResponse(
      athleteProfile,
      viewerFollowRequest
    );
  }

  async getMyAthleteProfile(user: SafeUser) {
    if (user.role !== UserRole.ATHLETE) {
      throw new ForbiddenException("Athlete role is required");
    }

    const athleteProfile = await this.prisma.athleteProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null,
        user: {
          deletedAt: null
        }
      },
      select: athleteProfileSelect
    });

    if (!athleteProfile) {
      throw new NotFoundException("Athlete profile not found");
    }

    return this.toAthleteOwnProfileResponse(athleteProfile);
  }

  async getMyCoachProfile(user: SafeUser) {
    if (user.role !== UserRole.COACH) {
      throw new ForbiddenException("Coach role is required");
    }

    const coachProfile = await this.prisma.coachProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null,
        user: {
          deletedAt: null
        }
      },
      select: coachProfileSelect
    });

    if (!coachProfile) {
      throw new NotFoundException("Coach profile not found");
    }

    return this.toCoachOwnProfileResponse(coachProfile);
  }

  async updateMyCoachProfile(
    user: SafeUser,
    dto: UpdateOwnCoachProfileDto
  ) {
    if (user.role !== UserRole.COACH) {
      throw new ForbiddenException("Coach role is required");
    }

    const coachProfile = await this.prisma.coachProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null,
        user: {
          deletedAt: null
        }
      },
      select: {
        id: true
      }
    });

    if (!coachProfile) {
      throw new NotFoundException("Coach profile not found");
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: {
          id: user.id
        },
        data: this.buildUserProfileUpdateData(dto)
      }),
      this.prisma.coachProfile.update({
        where: {
          id: coachProfile.id
        },
        data: this.buildCoachProfileUpdateData(dto)
      })
    ]);

    return this.getMyCoachProfile(user);
  }

  async updateMyAthleteProfile(
    user: SafeUser,
    dto: UpdateOwnAthleteProfileDto
  ) {
    if (user.role !== UserRole.ATHLETE) {
      throw new ForbiddenException("Athlete role is required");
    }

    const athleteProfile = await this.prisma.athleteProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null,
        user: {
          deletedAt: null
        }
      },
      select: {
        id: true
      }
    });

    if (!athleteProfile) {
      throw new NotFoundException("Athlete profile not found");
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: {
          id: user.id
        },
        data: this.buildUserProfileUpdateData(dto)
      }),
      this.prisma.athleteProfile.update({
        where: {
          id: athleteProfile.id
        },
        data: this.buildAthleteProfileUpdateData(dto)
      })
    ]);

    return this.getMyAthleteProfile(user);
  }

  private toProfilePreviewResponse(
    targetUser: ProfilePreviewUser,
    requesterUserId: string
  ) {
    const coachProfile = this.readActiveProfile(targetUser.coachProfile);
    const athleteProfile = this.readActiveProfile(targetUser.athleteProfile);

    return {
      userId: targetUser.id,
      role: targetUser.role,
      profileVisibility: targetUser.profileVisibility,
      visibilityLevel: this.readVisibilityLevel(targetUser, requesterUserId),
      displayName: targetUser.displayName,
      publicName: coachProfile?.publicName ?? athleteProfile?.publicName ?? null,
      city: coachProfile?.city ?? athleteProfile?.city ?? null,
      coachProfileId: coachProfile?.id ?? null,
      athleteProfileId: athleteProfile?.id ?? null
    };
  }

  private toCoachProfileResponse(
    coachProfile: CoachProfileRecord,
    requesterUserId: string,
    viewerFollow: ViewerFollow
  ) {
    const visibilityLevel = this.readProfileOwnerVisibilityLevel(
      coachProfile.user.id,
      coachProfile.user.profileVisibility,
      requesterUserId
    );
    const isExpanded = visibilityLevel !== "PRIVATE_PREVIEW";

    return {
      userId: coachProfile.user.id,
      role: coachProfile.user.role,
      profileVisibility: coachProfile.user.profileVisibility,
      visibilityLevel,
      displayName: coachProfile.user.displayName,
      avatarUrl: coachProfile.user.avatarUrl,
      publicName: coachProfile.publicName,
      city: coachProfile.city,
      coachProfileId: coachProfile.id,
      viewerFollow,
      ...(isExpanded ? { bio: coachProfile.bio } : {})
    };
  }

  private toCoachAthleteProfilePreviewResponse(
    athleteProfile: AthleteProfileRecord,
    viewerFollowRequest: IncomingFollowRequest
  ) {
    return {
      userId: athleteProfile.user.id,
      athleteProfileId: athleteProfile.id,
      role: athleteProfile.user.role,
      displayName: athleteProfile.user.displayName,
      avatarUrl: athleteProfile.user.avatarUrl,
      publicName: athleteProfile.publicName,
      city: athleteProfile.city,
      profileVisibility: athleteProfile.user.profileVisibility,
      visibilityLevel:
        athleteProfile.user.profileVisibility === ProfileVisibility.PUBLIC
          ? "PUBLIC"
          : "PRIVATE_PREVIEW",
      viewerFollowRequest
    };
  }

  private async readViewerFollow(
    requester: SafeUser,
    targetUserId: string
  ): Promise<ViewerFollow> {
    if (requester.role !== UserRole.ATHLETE) {
      return null;
    }

    return this.prisma.follow.findFirst({
      where: {
        followerUserId: requester.id,
        targetUserId,
        deletedAt: null
      },
      select: {
        id: true,
        status: true
      }
    });
  }

  private async readIncomingFollowRequest(
    followerUserId: string,
    targetUserId: string
  ): Promise<IncomingFollowRequest> {
    const follow = await this.prisma.follow.findFirst({
      where: {
        followerUserId,
        targetUserId,
        deletedAt: null
      },
      select: {
        id: true,
        status: true
      }
    });

    return follow
      ? {
          ...follow,
          direction: "INCOMING"
        }
      : null;
  }

  private toAthleteOwnProfileResponse(athleteProfile: AthleteProfileRecord) {
    return {
      userId: athleteProfile.user.id,
      role: athleteProfile.user.role,
      profileVisibility: athleteProfile.user.profileVisibility,
      visibilityLevel: "OWNER" satisfies VisibilityLevel,
      displayName: athleteProfile.user.displayName,
      avatarUrl: athleteProfile.user.avatarUrl,
      publicName: athleteProfile.publicName,
      city: athleteProfile.city,
      athleteProfileId: athleteProfile.id
    };
  }

  private toCoachOwnProfileResponse(coachProfile: CoachProfileRecord) {
    return {
      userId: coachProfile.user.id,
      role: coachProfile.user.role,
      profileVisibility: coachProfile.user.profileVisibility,
      visibilityLevel: "OWNER" satisfies VisibilityLevel,
      displayName: coachProfile.user.displayName,
      avatarUrl: coachProfile.user.avatarUrl,
      publicName: coachProfile.publicName,
      city: coachProfile.city,
      coachProfileId: coachProfile.id,
      bio: coachProfile.bio
    };
  }

  private readVisibilityLevel(
    targetUser: Pick<ProfilePreviewUser, "id" | "profileVisibility">,
    requesterUserId: string
  ): VisibilityLevel {
    return this.readProfileOwnerVisibilityLevel(
      targetUser.id,
      targetUser.profileVisibility,
      requesterUserId
    );
  }

  private readProfileOwnerVisibilityLevel(
    targetUserId: string,
    profileVisibility: ProfileVisibility,
    requesterUserId: string
  ): VisibilityLevel {
    if (targetUserId === requesterUserId) {
      return "OWNER";
    }

    if (profileVisibility === ProfileVisibility.PUBLIC) {
      return "PUBLIC";
    }

    return "PRIVATE_PREVIEW";
  }

  private readActiveProfile<T extends { deletedAt: Date | null }>(
    profile: T | null
  ) {
    return profile && !profile.deletedAt ? profile : null;
  }

  private buildUserProfileUpdateData(
    dto: UpdateOwnCoachProfileDto | UpdateOwnAthleteProfileDto
  ): Prisma.UserUpdateInput {
    const data: Prisma.UserUpdateInput = {};

    if (dto.displayName !== undefined) {
      data.displayName = this.normalizeOptionalText(dto.displayName);
    }

    if (dto.avatarUrl !== undefined) {
      data.avatarUrl = this.normalizeAvatarUrl(dto.avatarUrl);
    }

    if (dto.profileVisibility !== undefined) {
      data.profileVisibility = dto.profileVisibility;
    }

    return data;
  }

  private buildCoachProfileUpdateData(
    dto: UpdateOwnCoachProfileDto
  ): Prisma.CoachProfileUpdateInput {
    const data: Prisma.CoachProfileUpdateInput = {};

    if (dto.publicName !== undefined) {
      data.publicName = this.normalizeOptionalText(dto.publicName);
    }

    if (dto.bio !== undefined) {
      data.bio = this.normalizeOptionalText(dto.bio);
    }

    if (dto.city !== undefined) {
      data.city = this.normalizeOptionalText(dto.city);
    }

    return data;
  }

  private buildAthleteProfileUpdateData(
    dto: UpdateOwnAthleteProfileDto
  ): Prisma.AthleteProfileUpdateInput {
    const data: Prisma.AthleteProfileUpdateInput = {};

    if (dto.publicName !== undefined) {
      data.publicName = this.normalizeOptionalText(dto.publicName);
    }

    if (dto.city !== undefined) {
      data.city = this.normalizeOptionalText(dto.city);
    }

    return data;
  }

  private normalizeOptionalText(value: string) {
    const trimmed = value.trim();

    return trimmed || null;
  }

  private normalizeAvatarUrl(value: string | null) {
    if (value === null) {
      return null;
    }

    const trimmed = value.trim();

    if (!trimmed) {
      return null;
    }

    if (trimmed.length > 500) {
      throw new BadRequestException("Avatar URL is too long");
    }

    if (trimmed.startsWith("https://") || /^\/(?!\/)/.test(trimmed)) {
      return trimmed;
    }

    throw new BadRequestException("Avatar URL must be HTTPS or an app path");
  }
}
