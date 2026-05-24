import { Injectable } from "@nestjs/common";
import { Prisma, User, UserRole, UserStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export type SafeUser = Pick<
  User,
  | "id"
  | "mobile"
  | "email"
  | "role"
  | "status"
  | "displayName"
  | "avatarUrl"
  | "createdAt"
  | "updatedAt"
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

  async selectRole(id: string, role: UserRole) {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        role,
        status: UserStatus.ACTIVE
      }
    });

    if (role === UserRole.COACH) {
      await this.ensureCoachProfileForUser(user.id);
    }

    if (role === UserRole.ATHLETE) {
      await this.ensureAthleteProfileForUser(user.id);
    }

    return user;
  }

  async ensureCoachProfileForUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        displayName: true,
        mobile: true
      }
    });

    if (!user) {
      return null;
    }

    const existingProfile = await this.prisma.coachProfile.findUnique({
      where: { userId }
    });

    if (existingProfile) {
      if (!existingProfile.deletedAt) {
        return existingProfile;
      }

      return this.prisma.coachProfile.update({
        where: { userId },
        data: {
          deletedAt: null,
          publicName: existingProfile.publicName ?? user.displayName,
          phone: existingProfile.phone ?? user.mobile
        }
      });
    }

    return this.prisma.coachProfile.create({
      data: {
        userId,
        publicName: user.displayName,
        phone: user.mobile
      }
    });
  }

  async ensureAthleteProfileForUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        displayName: true,
        mobile: true
      }
    });

    if (!user) {
      return null;
    }

    const existingProfile = await this.prisma.athleteProfile.findUnique({
      where: { userId }
    });

    if (existingProfile) {
      if (!existingProfile.deletedAt) {
        return existingProfile;
      }

      return this.prisma.athleteProfile.update({
        where: { userId },
        data: {
          deletedAt: null,
          publicName: existingProfile.publicName ?? user.displayName,
          phone: existingProfile.phone ?? user.mobile
        }
      });
    }

    return this.prisma.athleteProfile.create({
      data: {
        userId,
        publicName: user.displayName,
        phone: user.mobile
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
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }
}
