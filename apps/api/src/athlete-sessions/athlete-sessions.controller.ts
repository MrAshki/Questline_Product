import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { AthleteSessionsService } from "./athlete-sessions.service";
import { ListAthleteSessionsDto } from "./dto/list-athlete-sessions.dto";

@Controller("athlete/sessions")
@UseGuards(AuthGuard)
export class AthleteSessionsController {
  constructor(
    private readonly athleteSessionsService: AthleteSessionsService
  ) {}

  @Get()
  async list(
    @CurrentUser() user: SafeUser,
    @Query() query: ListAthleteSessionsDto
  ) {
    return apiSuccess(await this.athleteSessionsService.list(user, query));
  }

  @Get(":id")
  async getById(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.athleteSessionsService.getById(user, id));
  }
}
