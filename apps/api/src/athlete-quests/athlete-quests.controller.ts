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
import { AthleteQuestsService } from "./athlete-quests.service";
import { ListAthleteQuestsDto } from "./dto/list-athlete-quests.dto";

@Controller("athlete/quests")
@UseGuards(AuthGuard)
export class AthleteQuestsController {
  constructor(private readonly athleteQuestsService: AthleteQuestsService) {}

  @Get()
  async list(
    @CurrentUser() user: SafeUser,
    @Query() query: ListAthleteQuestsDto
  ) {
    return apiSuccess(await this.athleteQuestsService.list(user, query));
  }

  @Get(":questId")
  async getById(
    @CurrentUser() user: SafeUser,
    @Param("questId", new ParseUUIDPipe({ version: "4" })) questId: string
  ) {
    return apiSuccess(await this.athleteQuestsService.getById(user, questId));
  }
}
