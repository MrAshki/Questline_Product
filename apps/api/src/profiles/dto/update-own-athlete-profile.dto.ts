import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength
} from "class-validator";
import { ProfileVisibility } from "@prisma/client";

export class UpdateOwnAthleteProfileDto {
  @IsString()
  @IsOptional()
  @MaxLength(80)
  displayName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  publicName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  city?: string;

  @IsEnum(ProfileVisibility)
  @IsOptional()
  profileVisibility?: ProfileVisibility;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  avatarUrl?: string | null;
}
