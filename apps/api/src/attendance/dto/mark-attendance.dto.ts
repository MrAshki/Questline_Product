import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import { AttendanceStatus } from "@prisma/client";

export class MarkAttendanceDto {
  @IsEnum(AttendanceStatus)
  status!: AttendanceStatus;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  note?: string;
}
