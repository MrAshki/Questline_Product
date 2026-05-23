import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import { AttendanceStatus } from "@prisma/client";

export class MarkQuestSessionAttendanceDto {
  @IsEnum(AttendanceStatus)
  status!: AttendanceStatus;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  note?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  excusedReason?: string;
}
