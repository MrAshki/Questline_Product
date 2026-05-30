import { IsEnum } from "class-validator";

export enum PlaceholderPaymentResult {
  SUCCESS = "SUCCESS",
  FAILED = "FAILED"
}

export class PlaceholderPaymentResultDto {
  @IsEnum(PlaceholderPaymentResult)
  result!: PlaceholderPaymentResult;
}
