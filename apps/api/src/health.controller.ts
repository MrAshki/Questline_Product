import { Controller, Get } from "@nestjs/common";
import { apiSuccess } from "./common/api-response";

@Controller("health")
export class HealthController {
  @Get()
  getHealth() {
    return apiSuccess({
      status: "ok",
      service: "QuestLine"
    });
  }
}
