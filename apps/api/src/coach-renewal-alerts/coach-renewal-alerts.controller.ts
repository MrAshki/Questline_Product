import { Controller, Get, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { CoachRenewalAlertsService } from "./coach-renewal-alerts.service";

@Controller("coach/renewal-alerts")
@UseGuards(AuthGuard)
export class CoachRenewalAlertsController {
  constructor(
    private readonly coachRenewalAlertsService: CoachRenewalAlertsService
  ) {}

  @Get()
  async list(@CurrentUser() user: SafeUser) {
    return apiSuccess(await this.coachRenewalAlertsService.list(user));
  }
}
