import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { AthleteQuestsController } from "./athlete-quests.controller";
import { AthleteQuestsService } from "./athlete-quests.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [AthleteQuestsController],
  providers: [AthleteQuestsService]
})
export class AthleteQuestsModule {}
