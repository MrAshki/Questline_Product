import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { CoachVerificationController } from "./coach-verification.controller";
import { CoachVerificationService } from "./coach-verification.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [CoachVerificationController],
  providers: [CoachVerificationService]
})
export class CoachVerificationModule {}
