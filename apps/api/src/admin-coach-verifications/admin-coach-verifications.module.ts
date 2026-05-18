import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { AdminCoachVerificationsController } from "./admin-coach-verifications.controller";
import { AdminCoachVerificationsService } from "./admin-coach-verifications.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [AdminCoachVerificationsController],
  providers: [AdminCoachVerificationsService]
})
export class AdminCoachVerificationsModule {}
