import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { AdminCoachVerificationsService } from "./admin-coach-verifications.service";
import { ListAdminCoachVerificationsDto } from "./dto/list-admin-coach-verifications.dto";
import { ReviewCoachVerificationDto } from "./dto/review-coach-verification.dto";

@Controller("admin/coach-verifications")
@UseGuards(AuthGuard)
export class AdminCoachVerificationsController {
  constructor(
    private readonly adminCoachVerificationsService: AdminCoachVerificationsService
  ) {}

  @Get()
  async list(
    @CurrentUser() user: SafeUser,
    @Query() query: ListAdminCoachVerificationsDto
  ) {
    return apiSuccess(await this.adminCoachVerificationsService.list(user, query));
  }

  @Get(":id")
  async getById(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.adminCoachVerificationsService.getById(user, id));
  }

  @Post(":id/review")
  async review(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: ReviewCoachVerificationDto
  ) {
    return apiSuccess(
      await this.adminCoachVerificationsService.review(user, id, dto)
    );
  }
}
