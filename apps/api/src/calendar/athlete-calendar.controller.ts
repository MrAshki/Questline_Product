import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { CalendarService } from "./calendar.service";
import { ListCalendarDto } from "./dto/list-calendar.dto";

@Controller("athlete/calendar")
@UseGuards(AuthGuard)
export class AthleteCalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get()
  async list(@CurrentUser() user: SafeUser, @Query() query: ListCalendarDto) {
    return apiSuccess(
      await this.calendarService.listAthleteCalendar(user, query)
    );
  }
}
