import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { AthleteInvitesService } from "./athlete-invites.service";
import { RespondAthleteInviteDto } from "./dto/respond-athlete-invite.dto";

@Controller("athlete/invites")
@UseGuards(AuthGuard)
export class AthleteInvitesController {
  constructor(private readonly athleteInvitesService: AthleteInvitesService) {}

  @Get()
  async list(@CurrentUser() user: SafeUser) {
    return apiSuccess(await this.athleteInvitesService.list(user));
  }

  @Post(":id/respond")
  async respond(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: RespondAthleteInviteDto
  ) {
    return apiSuccess(await this.athleteInvitesService.respond(user, id, dto));
  }
}
