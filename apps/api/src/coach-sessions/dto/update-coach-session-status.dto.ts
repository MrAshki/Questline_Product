import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { SessionStatus } from "@prisma/client";

export const MANUAL_COACH_SESSION_STATUSES = [
  SessionStatus.IN_PROGRESS,
  SessionStatus.COMPLETED,
  SessionStatus.CANCELLED,
  SessionStatus.NO_SHOW
] as const;

export class UpdateCoachSessionStatusDto {
  @IsIn(MANUAL_COACH_SESSION_STATUSES)
  status!: (typeof MANUAL_COACH_SESSION_STATUSES)[number];

  @IsString()
  @IsOptional()
  @MaxLength(500)
  cancellationReason?: string;
}
