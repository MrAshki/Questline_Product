import { IsNotEmpty, IsOptional, IsString, MinLength } from "class-validator";

export class LoginDto {
  @IsString()
  @IsOptional()
  identifier?: string;

  @IsString()
  @IsOptional()
  emailOrMobile?: string;

  @IsString()
  @IsOptional()
  @IsNotEmpty()
  mobile?: string;

  @IsString()
  @MinLength(8)
  password!: string;
}
