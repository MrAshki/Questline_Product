import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";
import { QuestParticipantSource } from "@prisma/client";

export const MANUAL_QUEST_PARTICIPANT_SOURCES = [
  QuestParticipantSource.PRIVATE_INVITE,
  QuestParticipantSource.COACH_ADDED
] as const;

export class CreateQuestParticipantDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  phone!: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  localDisplayName?: string;

  @IsIn(MANUAL_QUEST_PARTICIPANT_SOURCES)
  @IsOptional()
  source?: (typeof MANUAL_QUEST_PARTICIPANT_SOURCES)[number];
}
