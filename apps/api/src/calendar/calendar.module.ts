import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { AthleteCalendarController } from "./athlete-calendar.controller";
import { CalendarService } from "./calendar.service";
import { CoachCalendarController } from "./coach-calendar.controller";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [AthleteCalendarController, CoachCalendarController],
  providers: [CalendarService]
})
export class CalendarModule {}
