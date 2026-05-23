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
import { CreateCoachQuestSessionDto } from "./dto/create-coach-quest-session.dto";
import { ListCoachQuestSessionsDto } from "./dto/list-coach-quest-sessions.dto";
import { MarkQuestSessionAttendanceDto } from "./dto/mark-quest-session-attendance.dto";
import { UpdateCoachQuestSessionStatusDto } from "./dto/update-coach-quest-session-status.dto";

@Controller("coach/quests/:questId/sessions")
@UseGuards(AuthGuard)
export class CoachQuestSessionsController {
  constructor(private readonly coachSessionsService: CoachSessionsService) {}

  @Get()
  async list(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Query() query: ListCoachQuestSessionsDto
  ) {
    return apiSuccess(
      await this.coachSessionsService.listForQuest(user, questId, query)
    );
  }

  @Post()
  async create(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Body() dto: CreateCoachQuestSessionDto
  ) {
    return apiSuccess(
      await this.coachSessionsService.createForQuest(user, questId, dto)
    );
  }

  @Get(":sessionId")
  async getById(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Param("sessionId", new ParseUUIDPipe({ version: "4" })) sessionId: string
  ) {
    return apiSuccess(
      await this.coachSessionsService.getByIdForQuest(
        user,
        questId,
        sessionId
      )
    );
  }

  @Patch(":sessionId/status")
  async updateStatus(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Param("sessionId", new ParseUUIDPipe({ version: "4" })) sessionId: string,
    @Body() dto: UpdateCoachQuestSessionStatusDto
  ) {
    return apiSuccess(
      await this.coachSessionsService.updateStatusForQuest(
        user,
        questId,
        sessionId,
        dto
      )
    );
  }

  @Get(":sessionId/attendance")
  async getAttendance(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Param("sessionId", new ParseUUIDPipe({ version: "4" })) sessionId: string
  ) {
    return apiSuccess(
      await this.coachSessionsService.getAttendanceForQuestSession(
        user,
        questId,
        sessionId
      )
    );
  }

  @Patch(":sessionId/attendance/:questParticipantId")
  async markAttendance(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Param("sessionId", new ParseUUIDPipe({ version: "4" })) sessionId: string,
    @Param("questParticipantId", new ParseUUIDPipe({ version: "4" }))
    questParticipantId: string,
    @Body() dto: MarkQuestSessionAttendanceDto
  ) {
    return apiSuccess(
      await this.coachSessionsService.markAttendanceForQuestSession(
        user,
        questId,
        sessionId,
        questParticipantId,
        dto
      )
    );
  }
}
