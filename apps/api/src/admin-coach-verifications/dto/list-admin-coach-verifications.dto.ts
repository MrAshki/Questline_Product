import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, Max, Min } from "class-validator";
import { CoachVerificationStatus } from "@prisma/client";

export class ListAdminCoachVerificationsDto {
  @IsEnum(CoachVerificationStatus)
  @IsOptional()
  status?: CoachVerificationStatus;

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
