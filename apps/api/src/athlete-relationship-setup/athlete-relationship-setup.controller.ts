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
import { AthleteRelationshipSetupService } from "./athlete-relationship-setup.service";
import { SubmitAthleteRelationshipSetupDto } from "./dto/submit-athlete-relationship-setup.dto";

@Controller("athlete/relationships")
@UseGuards(AuthGuard)
export class AthleteRelationshipSetupController {
  constructor(
    private readonly athleteRelationshipSetupService: AthleteRelationshipSetupService
  ) {}

  @Get(":id/setup")
  async getSetup(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(
      await this.athleteRelationshipSetupService.getSetup(user, id)
    );
  }

  @Post(":id/setup")
  async submitSetup(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: SubmitAthleteRelationshipSetupDto
  ) {
    return apiSuccess(
      await this.athleteRelationshipSetupService.submitSetup(user, id, dto)
    );
  }
}
