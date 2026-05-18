import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { ApiConfigModule } from "./config/api-config.module";
import { PrismaModule } from "./prisma/prisma.module";

@Module({
  imports: [ApiConfigModule, PrismaModule],
  controllers: [HealthController]
})
export class AppModule {}
