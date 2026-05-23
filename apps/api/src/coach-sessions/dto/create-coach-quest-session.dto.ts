import {
  IsDateString,
  IsOptional,
  IsString,
  MaxLength
} from "class-validator";

export class CreateCoachQuestSessionDto {
  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  locationText?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  addressText?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  considerations?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  coachNote?: string;
}
