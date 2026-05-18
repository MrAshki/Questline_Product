import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { AuthModule } from "./auth/auth.module";
import { ApiConfigModule } from "./config/api-config.module";
import { PrismaModule } from "./prisma/prisma.module";

@Module({
  imports: [ApiConfigModule, PrismaModule, AuthModule],
  controllers: [HealthController]
})
export class AppModule {}
