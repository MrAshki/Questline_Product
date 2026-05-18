import { Controller, Get } from "@nestjs/common";
import { apiSuccess } from "../common/api-response";
import { SportDisciplinesService } from "./sport-disciplines.service";

@Controller("sport-disciplines")
export class SportDisciplinesController {
  constructor(
    private readonly sportDisciplinesService: SportDisciplinesService
  ) {}

  @Get()
  async findActive() {
    return apiSuccess({
      sportDisciplines: await this.sportDisciplinesService.findActive()
    });
  }
}
