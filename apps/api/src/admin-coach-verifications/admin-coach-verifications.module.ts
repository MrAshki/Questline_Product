import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { AdminCoachVerificationsController } from "./admin-coach-verifications.controller";
import { AdminCoachVerificationsService } from "./admin-coach-verifications.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [AdminCoachVerificationsController],
  providers: [AdminCoachVerificationsService]
})
export class AdminCoachVerificationsModule {}
