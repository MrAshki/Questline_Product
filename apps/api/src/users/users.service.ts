import { Injectable } from "@nestjs/common";
import { Prisma, User, UserRole, UserStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export type SafeUser = Pick<
  User,
  "id" | "mobile" | "email" | "role" | "status" | "displayName" | "createdAt" | "updatedAt"
>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.UserCreateInput) {
    return this.prisma.user.create({ data });
  }

  findByMobile(mobile: string) {
    return this.prisma.user.findUnique({ where: { mobile } });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findByIdentifier(identifier: string) {
    return this.prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { mobile: identifier }]
      }
    });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  selectRole(id: string, role: UserRole) {
    return this.prisma.user.update({
      where: { id },
      data: {
        role,
        status: UserStatus.ACTIVE
      }
    });
  }

  toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      mobile: user.mobile,
      email: user.email,
      role: user.role,
      status: user.status,
      displayName: user.displayName,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }
}
