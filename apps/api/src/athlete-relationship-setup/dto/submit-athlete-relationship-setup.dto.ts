import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export enum AthleteRelationshipExperienceLevel {
  BEGINNER = "BEGINNER",
  INTERMEDIATE = "INTERMEDIATE",
  ADVANCED = "ADVANCED"
}

export class SubmitAthleteRelationshipSetupDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  goal!: string;

  @IsEnum(AthleteRelationshipExperienceLevel)
  experienceLevel!: AthleteRelationshipExperienceLevel;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  limitations?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}
