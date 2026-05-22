import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength
} from "class-validator";

export class CreateCoachQuestSessionDto {
  @IsUUID("4")
  questParticipantId!: string;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  coachNote?: string;
}
