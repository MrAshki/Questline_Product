import { Type } from "class-transformer";
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min
} from "class-validator";
import { PaymentStatus } from "@prisma/client";

export class ListPaymentsDto {
  @IsEnum(PaymentStatus)
  @IsOptional()
  status?: PaymentStatus;

  @IsUUID("4")
  @IsOptional()
  coachAthleteConnectionId?: string;

  @IsUUID("4")
  @IsOptional()
  coachQuestId?: string;

  @IsUUID("4")
  @IsOptional()
  questParticipantId?: string;

  @IsDateString()
  @IsOptional()
  from?: string;

  @IsDateString()
  @IsOptional()
  to?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  @IsOptional()
  limit?: number;
}
