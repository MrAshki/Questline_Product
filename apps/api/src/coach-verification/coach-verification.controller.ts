import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { CoachVerificationService } from "./coach-verification.service";
import { SubmitCoachVerificationDto } from "./dto/submit-coach-verification.dto";

@Controller("coach/verification")
@UseGuards(AuthGuard)
export class CoachVerificationController {
  constructor(
    private readonly coachVerificationService: CoachVerificationService
  ) {}

  @Get("status")
  async getStatus(@CurrentUser() user: SafeUser) {
    return apiSuccess(await this.coachVerificationService.getStatus(user));
  }

  @Post()
  async submit(
    @CurrentUser() user: SafeUser,
    @Body() dto: SubmitCoachVerificationDto
  ) {
    return apiSuccess(await this.coachVerificationService.submit(user, dto));
  }
}
