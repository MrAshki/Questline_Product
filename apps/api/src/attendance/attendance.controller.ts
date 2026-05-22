import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { AttendanceService } from "./attendance.service";
import { ListCoachAttendanceDto } from "./dto/list-coach-attendance.dto";
import { MarkAttendanceDto } from "./dto/mark-attendance.dto";

@Controller()
@UseGuards(AuthGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post("sessions/:sessionId/attendance")
  async markForSession(
    @CurrentUser() user: SafeUser,
    @Param("sessionId", new ParseUUIDPipe({ version: "4" })) sessionId: string,
    @Body() dto: MarkAttendanceDto
  ) {
    return apiSuccess(
      await this.attendanceService.markForSession(user, sessionId, dto)
    );
  }

  @Get("sessions/:sessionId/attendance")
  async getForSession(
    @CurrentUser() user: SafeUser,
    @Param("sessionId", new ParseUUIDPipe({ version: "4" })) sessionId: string
  ) {
    return apiSuccess(
      await this.attendanceService.getForSession(user, sessionId)
    );
  }

  @Get("coach/attendance")
  async listForCoach(
    @CurrentUser() user: SafeUser,
    @Query() query: ListCoachAttendanceDto
  ) {
    return apiSuccess(await this.attendanceService.listForCoach(user, query));
  }
}
