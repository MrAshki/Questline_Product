import { Module } from "@nestjs/common";
import { AdminCoachVerificationsModule } from "./admin-coach-verifications/admin-coach-verifications.module";
import { AthleteInvitesModule } from "./athlete-invites/athlete-invites.module";
import { AthleteQuestsModule } from "./athlete-quests/athlete-quests.module";
import { AthleteRelationshipSetupModule } from "./athlete-relationship-setup/athlete-relationship-setup.module";
import { AthleteSessionsModule } from "./athlete-sessions/athlete-sessions.module";
import { HealthController } from "./health.controller";
import { AttendanceModule } from "./attendance/attendance.module";
import { AuthModule } from "./auth/auth.module";
import { CalendarModule } from "./calendar/calendar.module";
import { CoachAthletesModule } from "./coach-athletes/coach-athletes.module";
import { CoachQuestsModule } from "./coach-quests/coach-quests.module";
import { CoachRenewalAlertsModule } from "./coach-renewal-alerts/coach-renewal-alerts.module";
import { CoachSessionsModule } from "./coach-sessions/coach-sessions.module";
import { CoachVerificationModule } from "./coach-verification/coach-verification.module";
import { ApiConfigModule } from "./config/api-config.module";
import { FollowsModule } from "./follows/follows.module";
import { PaymentsModule } from "./payments/payments.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProfilesModule } from "./profiles/profiles.module";
import { SportDisciplinesModule } from "./sport-disciplines/sport-disciplines.module";

@Module({
  imports: [
    ApiConfigModule,
    PrismaModule,
    AuthModule,
    CalendarModule,
    CoachVerificationModule,
    CoachAthletesModule,
    CoachQuestsModule,
    CoachSessionsModule,
    CoachRenewalAlertsModule,
    AttendanceModule,
    AthleteInvitesModule,
    AthleteQuestsModule,
    AthleteSessionsModule,
    AthleteRelationshipSetupModule,
    AdminCoachVerificationsModule,
    FollowsModule,
    PaymentsModule,
    ProfilesModule,
    SportDisciplinesModule
  ],
  controllers: [HealthController]
})
export class AppModule {}
