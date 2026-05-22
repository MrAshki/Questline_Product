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
import { CoachQuestsService } from "./coach-quests.service";
import { CreateCoachQuestDto } from "./dto/create-coach-quest.dto";
import { CreateQuestParticipantDto } from "./dto/create-quest-participant.dto";
import { ListCoachQuestsDto } from "./dto/list-coach-quests.dto";
import { UpdateCoachQuestDto } from "./dto/update-coach-quest.dto";

@Controller("coach/quests")
@UseGuards(AuthGuard)
export class CoachQuestsController {
  constructor(private readonly coachQuestsService: CoachQuestsService) {}

  @Get()
  async list(
    @CurrentUser() user: SafeUser,
    @Query() query: ListCoachQuestsDto
  ) {
    return apiSuccess(await this.coachQuestsService.list(user, query));
  }

  @Post()
  async create(
    @CurrentUser() user: SafeUser,
    @Body() dto: CreateCoachQuestDto
  ) {
    return apiSuccess(await this.coachQuestsService.create(user, dto));
  }

  @Get(":questId")
  async getById(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string
  ) {
    return apiSuccess(await this.coachQuestsService.getById(user, questId));
  }

  @Patch(":questId")
  async updateDraft(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Body() dto: UpdateCoachQuestDto
  ) {
    return apiSuccess(
      await this.coachQuestsService.updateDraft(user, questId, dto)
    );
  }

  @Post(":questId/publish")
  async publish(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string
  ) {
    return apiSuccess(await this.coachQuestsService.publish(user, questId));
  }

  @Post(":questId/close")
  async close(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string
  ) {
    return apiSuccess(await this.coachQuestsService.close(user, questId));
  }

  @Post(":questId/cancel")
  async cancel(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string
  ) {
    return apiSuccess(await this.coachQuestsService.cancel(user, questId));
  }

  @Get(":questId/participants")
  async listParticipants(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string
  ) {
    return apiSuccess(
      await this.coachQuestsService.listParticipants(user, questId)
    );
  }

  @Post(":questId/participants")
  async addParticipant(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Body() dto: CreateQuestParticipantDto
  ) {
    return apiSuccess(
      await this.coachQuestsService.addParticipant(user, questId, dto)
    );
  }

  @Post(":questId/participants/:participantId/activate")
  async activateParticipant(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Param("participantId", new ParseUUIDPipe({ version: "4" }))
    participantId: string
  ) {
    return apiSuccess(
      await this.coachQuestsService.activateParticipant(
        user,
        questId,
        participantId
      )
    );
  }

  @Post(":questId/participants/:participantId/cancel")
  async cancelParticipant(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string,
    @Param("participantId", new ParseUUIDPipe({ version: "4" }))
    participantId: string
  ) {
    return apiSuccess(
      await this.coachQuestsService.cancelParticipant(
        user,
        questId,
        participantId
      )
    );
  }
}
