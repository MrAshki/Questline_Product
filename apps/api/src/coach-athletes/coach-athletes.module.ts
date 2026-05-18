import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { UsersModule } from "../users/users.module";
import { CoachAthletesController } from "./coach-athletes.controller";
import { CoachAthletesService } from "./coach-athletes.service";

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [CoachAthletesController],
  providers: [CoachAthletesService]
})
export class CoachAthletesModule {}
