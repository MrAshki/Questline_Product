import { Type } from "class-transformer";
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested
} from "class-validator";
import { CoachVerificationDocumentType } from "@prisma/client";

export class CoachVerificationDocumentDto {
  @IsEnum(CoachVerificationDocumentType)
  type!: CoachVerificationDocumentType;

  @IsString()
  @IsNotEmpty()
  storageKey!: string;

  @IsString()
  @IsOptional()
  fileName?: string;

  @IsString()
  @IsOptional()
  mimeType?: string;

  @IsUUID("4")
  @IsOptional()
  sportDisciplineId?: string;
}

export class SubmitCoachVerificationDto {
  @IsString()
  @IsNotEmpty()
  legalFirstName!: string;

  @IsString()
  @IsNotEmpty()
  legalLastName!: string;

  @IsString()
  @IsNotEmpty()
  nationalId!: string;

  @IsString()
  @IsNotEmpty()
  address!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsString()
  @IsNotEmpty()
  shebaNumber!: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID("4", { each: true })
  sportDisciplineIds!: string[];

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => CoachVerificationDocumentDto)
  documents!: CoachVerificationDocumentDto[];
}
