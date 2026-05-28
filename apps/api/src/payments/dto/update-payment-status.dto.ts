import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import { PaymentStatus } from "@prisma/client";

export class UpdatePaymentStatusDto {
  @IsEnum(PaymentStatus)
  status!: PaymentStatus;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  note?: string;
}
