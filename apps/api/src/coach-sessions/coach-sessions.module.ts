import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { CoachQuestSessionsController } from "./coach-quest-sessions.controller";
import { CoachSessionsController } from "./coach-sessions.controller";
import { CoachSessionsService } from "./coach-sessions.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [CoachSessionsController, CoachQuestSessionsController],
  providers: [CoachSessionsService]
})
export class CoachSessionsModule {}
