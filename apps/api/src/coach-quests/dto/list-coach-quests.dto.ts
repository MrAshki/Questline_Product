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
import { CoachQuestStatus, CoachQuestVisibility } from "@prisma/client";

export class ListCoachQuestsDto {
  @IsEnum(CoachQuestStatus)
  @IsOptional()
  status?: CoachQuestStatus;

  @IsEnum(CoachQuestVisibility)
  @IsOptional()
  visibility?: CoachQuestVisibility;

  @IsUUID("4")
  @IsOptional()
  sportDisciplineId?: string;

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
