import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { AthleteRelationshipSetupController } from "./athlete-relationship-setup.controller";
import { AthleteRelationshipSetupService } from "./athlete-relationship-setup.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [AthleteRelationshipSetupController],
  providers: [AthleteRelationshipSetupService]
})
export class AthleteRelationshipSetupModule {}
