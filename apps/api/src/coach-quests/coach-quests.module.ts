import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { CoachQuestsController } from "./coach-quests.controller";
import { CoachQuestsService } from "./coach-quests.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [CoachQuestsController],
  providers: [CoachQuestsService]
})
export class CoachQuestsModule {}
