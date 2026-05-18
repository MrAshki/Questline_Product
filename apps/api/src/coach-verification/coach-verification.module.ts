import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { CoachVerificationController } from "./coach-verification.controller";
import { CoachVerificationService } from "./coach-verification.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [CoachVerificationController],
  providers: [CoachVerificationService]
})
export class CoachVerificationModule {}
