import {
  Body,
  Controller,
  Delete,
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
import { CoachAthletesService } from "./coach-athletes.service";
import { CreateCoachAthleteDto } from "./dto/create-coach-athlete.dto";
import { ListCoachAthletesDto } from "./dto/list-coach-athletes.dto";
import { UpdateCoachAthleteDto } from "./dto/update-coach-athlete.dto";

@Controller("coach/athletes")
@UseGuards(AuthGuard)
export class CoachAthletesController {
  constructor(private readonly coachAthletesService: CoachAthletesService) {}

  @Get()
  async list(
    @CurrentUser() user: SafeUser,
    @Query() query: ListCoachAthletesDto
  ) {
    return apiSuccess(await this.coachAthletesService.list(user, query));
  }

  @Post()
  async create(
    @CurrentUser() user: SafeUser,
    @Body() dto: CreateCoachAthleteDto
  ) {
    return apiSuccess(await this.coachAthletesService.create(user, dto));
  }

  @Get(":id")
  async getById(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.coachAthletesService.getById(user, id));
  }

  @Patch(":id")
  async update(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: UpdateCoachAthleteDto
  ) {
    return apiSuccess(await this.coachAthletesService.update(user, id, dto));
  }

  @Delete(":id")
  async delete(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    await this.coachAthletesService.delete(user, id);

    return apiSuccess({ deleted: true });
  }
}
