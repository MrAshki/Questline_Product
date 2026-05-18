import { UserRole } from "@prisma/client";
import { IsIn } from "class-validator";

export const SELF_SELECTABLE_USER_ROLES: UserRole[] = [
  UserRole.ATHLETE,
  UserRole.COACH
];

export class SelectRoleDto {
  @IsIn(SELF_SELECTABLE_USER_ROLES)
  role!: UserRole;
}
