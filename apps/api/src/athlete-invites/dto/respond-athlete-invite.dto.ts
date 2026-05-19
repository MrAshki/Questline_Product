import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";

export enum AthleteInviteDecision {
  ACCEPTED = "ACCEPTED",
  REJECTED = "REJECTED"
}

export class RespondAthleteInviteDto {
  @IsEnum(AthleteInviteDecision)
  decision!: AthleteInviteDecision;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  reason?: string;
}
