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
  @MaxLength(1000)
  coachNote?: string;
}
