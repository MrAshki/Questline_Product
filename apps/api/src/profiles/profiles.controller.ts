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

  @Get("coaches/me/profile")
  async getMyCoachProfile(@CurrentUser() user: SafeUser) {
    return apiSuccess(await this.profilesService.getMyCoachProfile(user));
  }

  @Get("athletes/me/profile")
  async getMyAthleteProfile(@CurrentUser() user: SafeUser) {
    return apiSuccess(await this.profilesService.getMyAthleteProfile(user));
  }

  @Get("coaches/:id/profile")
  async getCoachProfile(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.profilesService.getCoachProfile(user, id));
  }
}
