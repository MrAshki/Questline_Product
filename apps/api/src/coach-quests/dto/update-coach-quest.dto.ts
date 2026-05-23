import { Type } from "class-transformer";
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min
} from "class-validator";
import { CoachQuestVisibility } from "@prisma/client";

export class UpdateCoachQuestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @IsOptional()
  title?: string;

  @IsUUID("4")
  @IsOptional()
  sportDisciplineId?: string;

  @IsEnum(CoachQuestVisibility)
  @IsOptional()
  visibility?: CoachQuestVisibility;

  @IsString()
  @IsOptional()
  @MaxLength(280)
  summary?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(4000)
  description?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  locationText?: string | null;

  @IsDateString()
  @IsOptional()
  startsAt?: string | null;

  @IsDateString()
  @IsOptional()
  endsAt?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  plannedSessionCount?: number;

  @IsString()
  @Matches(/^\d+$/)
  @MaxLength(14)
  @IsOptional()
  priceAmount?: string | null;

  @IsString()
  @Matches(/^[A-Z]{3}$/)
  @IsOptional()
  currencyCode?: string;
}
