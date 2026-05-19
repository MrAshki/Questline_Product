import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { AthleteSessionsController } from "./athlete-sessions.controller";
import { AthleteSessionsService } from "./athlete-sessions.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [AthleteSessionsController],
  providers: [AthleteSessionsService]
})
export class AthleteSessionsModule {}
