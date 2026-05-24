import { CalendarEventSourceType, CalendarEventStatus } from "@prisma/client";
import { IsDateString, IsEnum, IsOptional, IsUUID } from "class-validator";

export class ListCalendarDto {
  @IsDateString()
  from!: string;

  @IsDateString()
  to!: string;

  @IsEnum(CalendarEventStatus)
  @IsOptional()
  status?: CalendarEventStatus;

  @IsEnum(CalendarEventSourceType)
  @IsOptional()
  sourceType?: CalendarEventSourceType;

  @IsUUID("4")
  @IsOptional()
  questId?: string;

  @IsUUID("4")
  @IsOptional()
  sessionId?: string;
}
