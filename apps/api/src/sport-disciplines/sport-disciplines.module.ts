import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { SportDisciplinesController } from "./sport-disciplines.controller";
import { SportDisciplinesService } from "./sport-disciplines.service";

@Module({
  imports: [PrismaModule],
  controllers: [SportDisciplinesController],
  providers: [SportDisciplinesService]
})
export class SportDisciplinesModule {}
