import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { QuestSessionStatus } from "@prisma/client";

export const MANUAL_COACH_QUEST_SESSION_STATUSES = [
  QuestSessionStatus.IN_PROGRESS,
  QuestSessionStatus.COMPLETED,
  QuestSessionStatus.CANCELLED
] as const;

export class UpdateCoachQuestSessionStatusDto {
  @IsIn(MANUAL_COACH_QUEST_SESSION_STATUSES)
  status!: (typeof MANUAL_COACH_QUEST_SESSION_STATUSES)[number];

  @IsString()
  @IsOptional()
  @MaxLength(500)
  cancellationReason?: string;
}
