import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { CreatePaymentDto } from "./dto/create-payment.dto";
import { ListPaymentsDto } from "./dto/list-payments.dto";
import { PlaceholderPaymentResultDto } from "./dto/placeholder-payment-result.dto";
import { UpdatePaymentStatusDto } from "./dto/update-payment-status.dto";
import { PaymentsService } from "./payments.service";

@Controller()
@UseGuards(AuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post("coach/payments")
  async createForCoach(
    @CurrentUser() user: SafeUser,
    @Body() dto: CreatePaymentDto
  ) {
    return apiSuccess(await this.paymentsService.createForCoach(user, dto));
  }

  @Get("coach/payments")
  async listForCoach(
    @CurrentUser() user: SafeUser,
    @Query() query: ListPaymentsDto
  ) {
    return apiSuccess(await this.paymentsService.listForCoach(user, query));
  }

  @Get("athlete/payments")
  async listForAthlete(
    @CurrentUser() user: SafeUser,
    @Query() query: ListPaymentsDto
  ) {
    return apiSuccess(await this.paymentsService.listForAthlete(user, query));
  }

  @Get("payments/:id")
  async getById(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.paymentsService.getById(user, id));
  }

  @Post("athlete/payments/:id/placeholder-result")
  async applyPlaceholderResult(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: PlaceholderPaymentResultDto
  ) {
    return apiSuccess(
      await this.paymentsService.applyPlaceholderResult(user, id, dto)
    );
  }

  @Patch("coach/payments/:id/status")
  async updateStatusForCoach(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: UpdatePaymentStatusDto
  ) {
    return apiSuccess(
      await this.paymentsService.updateStatusForCoach(user, id, dto)
    );
  }
}
