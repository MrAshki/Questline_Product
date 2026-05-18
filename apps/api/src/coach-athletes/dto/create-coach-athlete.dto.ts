import { IsNotEmpty, IsString, IsUUID } from "class-validator";

export class CreateCoachAthleteDto {
  @IsString()
  @IsNotEmpty()
  localDisplayName!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsUUID("4")
  sportDisciplineId!: string;
}
