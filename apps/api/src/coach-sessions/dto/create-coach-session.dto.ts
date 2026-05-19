import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength
} from "class-validator";

export class CreateCoachSessionDto {
  @IsUUID("4")
  coachAthleteConnectionId!: string;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  coachNote?: string;
}

