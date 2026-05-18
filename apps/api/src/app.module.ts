import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { AuthModule } from "./auth/auth.module";
import { CoachVerificationModule } from "./coach-verification/coach-verification.module";
import { ApiConfigModule } from "./config/api-config.module";
import { PrismaModule } from "./prisma/prisma.module";

@Module({
  imports: [ApiConfigModule, PrismaModule, AuthModule, CoachVerificationModule],
  controllers: [HealthController]
})
export class AppModule {}
