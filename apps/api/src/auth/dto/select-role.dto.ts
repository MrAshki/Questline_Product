import { UserRole } from "@prisma/client";
import { IsIn, IsUUID } from "class-validator";

export const SELF_SELECTABLE_USER_ROLES: UserRole[] = [
  UserRole.ATHLETE,
  UserRole.COACH,
  UserRole.CLUB_ADMIN,
  UserRole.PARENT
];

export class SelectRoleDto {
  @IsUUID()
  userId!: string;

  @IsIn(SELF_SELECTABLE_USER_ROLES)
  role!: UserRole;
}
