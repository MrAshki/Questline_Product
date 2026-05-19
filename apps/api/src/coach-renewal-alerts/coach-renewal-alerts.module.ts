import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { CoachRenewalAlertsController } from "./coach-renewal-alerts.controller";
import { CoachRenewalAlertsService } from "./coach-renewal-alerts.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [CoachRenewalAlertsController],
  providers: [CoachRenewalAlertsService]
})
export class CoachRenewalAlertsModule {}
