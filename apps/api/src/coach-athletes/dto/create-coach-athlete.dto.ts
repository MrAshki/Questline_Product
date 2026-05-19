import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength
} from "class-validator";

export class CreateCoachAthleteDto {
  @IsString()
  @IsNotEmpty()
  localDisplayName!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsUUID("4")
  sportDisciplineId!: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  message?: string;
}
