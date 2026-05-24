import {
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { Prisma, ProfileVisibility, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";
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

    return this.toCoachProfileResponse(coachProfile, user.id);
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
    requesterUserId: string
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
      publicName: coachProfile.publicName,
      city: coachProfile.city,
      coachProfileId: coachProfile.id,
      ...(isExpanded ? { bio: coachProfile.bio } : {})
    };
  }

  private toAthleteOwnProfileResponse(athleteProfile: AthleteProfileRecord) {
    return {
      userId: athleteProfile.user.id,
      role: athleteProfile.user.role,
      profileVisibility: athleteProfile.user.profileVisibility,
      visibilityLevel: "OWNER" satisfies VisibilityLevel,
      displayName: athleteProfile.user.displayName,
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
}
