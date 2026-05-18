import { Type } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested
} from "class-validator";
import {
  CoachSportDisciplineApprovalStatus,
  CoachVerificationStatus
} from "@prisma/client";

export const REVIEW_VERIFICATION_STATUSES = [
  CoachVerificationStatus.APPROVED,
  CoachVerificationStatus.REJECTED,
  CoachVerificationStatus.NEEDS_MORE_INFO,
  CoachVerificationStatus.SUSPENDED
] as const;

export const REVIEW_DISCIPLINE_STATUSES = [
  CoachSportDisciplineApprovalStatus.APPROVED,
  CoachSportDisciplineApprovalStatus.REJECTED,
  CoachSportDisciplineApprovalStatus.NEEDS_MORE_INFO,
  CoachSportDisciplineApprovalStatus.SUSPENDED
] as const;

export class DisciplineDecisionDto {
  @IsUUID("4")
  sportDisciplineId!: string;

  @IsIn(REVIEW_DISCIPLINE_STATUSES)
  status!: (typeof REVIEW_DISCIPLINE_STATUSES)[number];

  @IsString()
  @IsOptional()
  reviewReason?: string;
}

export class ReviewCoachVerificationDto {
  @IsIn(REVIEW_VERIFICATION_STATUSES)
  status!: (typeof REVIEW_VERIFICATION_STATUSES)[number];

  @IsString()
  @IsOptional()
  reviewReason?: string;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => DisciplineDecisionDto)
  @IsOptional()
  disciplineDecisions?: DisciplineDecisionDto[];
}
