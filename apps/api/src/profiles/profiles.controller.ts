import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { UpdateOwnAthleteProfileDto } from "./dto/update-own-athlete-profile.dto";
import { UpdateOwnCoachProfileDto } from "./dto/update-own-coach-profile.dto";
import { UpdateProfileVisibilityDto } from "./dto/update-profile-visibility.dto";
import { ProfilesService } from "./profiles.service";

@Controller()
@UseGuards(AuthGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Patch("me/profile-visibility")
  async updateProfileVisibility(
    @CurrentUser() user: SafeUser,
    @Body() dto: UpdateProfileVisibilityDto
  ) {
    return apiSuccess(
      await this.profilesService.updateProfileVisibility(user, dto)
    );
  }

  @Get("users/:id/profile-preview")
  async getProfilePreview(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.profilesService.getProfilePreview(user, id));
  }

  @Get("coach/athlete-profiles/:athleteProfileId/preview")
  async getCoachAthleteProfilePreview(
    @CurrentUser() user: SafeUser,
    @Param("athleteProfileId", new ParseUUIDPipe({ version: "4" }))
    athleteProfileId: string
  ) {
    return apiSuccess(
      await this.profilesService.getCoachAthleteProfilePreview(
        user,
        athleteProfileId
      )
    );
  }

  @Get("coaches/me/profile")
  async getMyCoachProfile(@CurrentUser() user: SafeUser) {
    return apiSuccess(await this.profilesService.getMyCoachProfile(user));
  }

  @Patch("coaches/me/profile")
  async updateMyCoachProfile(
    @CurrentUser() user: SafeUser,
    @Body() dto: UpdateOwnCoachProfileDto
  ) {
    return apiSuccess(await this.profilesService.updateMyCoachProfile(user, dto));
  }

  @Get("athletes/me/profile")
  async getMyAthleteProfile(@CurrentUser() user: SafeUser) {
    return apiSuccess(await this.profilesService.getMyAthleteProfile(user));
  }

  @Patch("athletes/me/profile")
  async updateMyAthleteProfile(
    @CurrentUser() user: SafeUser,
    @Body() dto: UpdateOwnAthleteProfileDto
  ) {
    return apiSuccess(
      await this.profilesService.updateMyAthleteProfile(user, dto)
    );
  }

  @Get("coaches/:id/profile")
  async getCoachProfile(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.profilesService.getCoachProfile(user, id));
  }
}
