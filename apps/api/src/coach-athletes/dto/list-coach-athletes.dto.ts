import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";
import { CoachAthleteConnectionStatus } from "@prisma/client";

export class ListCoachAthletesDto {
  @IsEnum(CoachAthleteConnectionStatus)
  @IsOptional()
  status?: CoachAthleteConnectionStatus;

  @IsUUID("4")
  @IsOptional()
  sportDisciplineId?: string;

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
