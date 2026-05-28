import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength
} from "class-validator";

export class CreatePaymentDto {
  @IsUUID("4")
  @IsOptional()
  coachAthleteConnectionId?: string;

  @IsUUID("4")
  @IsOptional()
  questParticipantId?: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^[1-9]\d{0,13}$/)
  amount!: string;

  @IsString()
  @Matches(/^[A-Z]{3}$/)
  @IsOptional()
  currencyCode?: string;

  @IsDateString()
  @IsOptional()
  dueAt?: string;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  note?: string;
}
