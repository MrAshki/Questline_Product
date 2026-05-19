import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { CoachSessionsService } from "./coach-sessions.service";
import { CreateCoachSessionDto } from "./dto/create-coach-session.dto";
import { ListCoachSessionsDto } from "./dto/list-coach-sessions.dto";
import { UpdateCoachSessionStatusDto } from "./dto/update-coach-session-status.dto";

@Controller("coach/sessions")
@UseGuards(AuthGuard)
export class CoachSessionsController {
  constructor(private readonly coachSessionsService: CoachSessionsService) {}

  @Get()
  async list(
    @CurrentUser() user: SafeUser,
    @Query() query: ListCoachSessionsDto
  ) {
    return apiSuccess(await this.coachSessionsService.list(user, query));
  }

  @Post()
  async create(
    @CurrentUser() user: SafeUser,
    @Body() dto: CreateCoachSessionDto
  ) {
    return apiSuccess(await this.coachSessionsService.create(user, dto));
  }

  @Get(":id")
  async getById(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.coachSessionsService.getById(user, id));
  }

  @Patch(":id/status")
  async updateStatus(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: UpdateCoachSessionStatusDto
  ) {
    return apiSuccess(
      await this.coachSessionsService.updateStatus(user, id, dto)
    );
  }
}
