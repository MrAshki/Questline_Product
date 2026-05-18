import { User, UserStatus } from "@prisma/client";

export function isUserAllowedToAuthenticate(user: User): boolean {
  return (
    !user.deletedAt &&
    user.status !== UserStatus.SUSPENDED &&
    user.status !== UserStatus.DEACTIVATED &&
    user.status !== UserStatus.DELETED
  );
}
