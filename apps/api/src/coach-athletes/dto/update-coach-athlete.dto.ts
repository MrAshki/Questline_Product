import { IsIn, IsOptional, IsString } from "class-validator";
import { CoachAthleteConnectionStatus } from "@prisma/client";

export const MANUAL_COACH_ATHLETE_STATUSES = [
  CoachAthleteConnectionStatus.ACTIVE,
  CoachAthleteConnectionStatus.PAUSED,
  CoachAthleteConnectionStatus.ENDED,
  CoachAthleteConnectionStatus.CANCELLED
] as const;

export class UpdateCoachAthleteDto {
  @IsString()
  @IsOptional()
  localDisplayName?: string;

  @IsIn(MANUAL_COACH_ATHLETE_STATUSES)
  @IsOptional()
  status?: (typeof MANUAL_COACH_ATHLETE_STATUSES)[number];
}
