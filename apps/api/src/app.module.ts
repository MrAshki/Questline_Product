import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { ApiConfigModule } from "./config/api-config.module";

@Module({
  imports: [ApiConfigModule],
  controllers: [HealthController]
})
export class AppModule {}
