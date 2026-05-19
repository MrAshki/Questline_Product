import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { AthleteInvitesController } from "./athlete-invites.controller";
import { AthleteInvitesService } from "./athlete-invites.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [AthleteInvitesController],
  providers: [AthleteInvitesService]
})
export class AthleteInvitesModule {}
