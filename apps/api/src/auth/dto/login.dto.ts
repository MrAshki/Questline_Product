import { IsNotEmpty, IsString, MinLength } from "class-validator";

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  mobile!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}
