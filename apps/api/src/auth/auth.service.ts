import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException
} from "@nestjs/common";
import { Prisma, UserSessionStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import { AuthTokenService } from "./auth-token.service";
import { isUserAllowedToAuthenticate } from "./auth-user.util";
import { LoginDto } from "./dto/login.dto";
import { LogoutDto } from "./dto/logout.dto";
import { RegisterDto } from "./dto/register.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { SelectRoleDto } from "./dto/select-role.dto";
import { hashPassword, verifyPassword } from "./password.util";

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
    private readonly authTokenService: AuthTokenService
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const mobile = dto.mobile.trim();
    const [existingMobile, existingEmail] = await Promise.all([
      this.usersService.findByMobile(mobile),
      this.usersService.findByEmail(email)
    ]);

    if (existingEmail) {
      throw new ConflictException("Email already exists");
    }

    if (existingMobile) {
      throw new ConflictException("Mobile already exists");
    }

    try {
      const user = await this.usersService.create({
        mobile,
        email,
        displayName: dto.displayName,
        passwordHash: await hashPassword(dto.password)
      });

      return {
        user: this.usersService.toSafeUser(user)
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("Mobile or email already exists");
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const identifier = readLoginIdentifier(dto);
    const user = await this.usersService.findByIdentifier(identifier);

    if (!user?.passwordHash || !isUserAllowedToAuthenticate(user)) {
      throw new UnauthorizedException("Invalid email, mobile, or password");
    }

    const isPasswordValid = await verifyPassword(dto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid email, mobile, or password");
    }

    const expiresAt = this.authTokenService.getRefreshTokenExpiresAt();
    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        expiresAt
      }
    });
    const accessToken = this.authTokenService.signAccessToken(user.id, session.id);
    const refreshToken = this.authTokenService.signRefreshToken(
      user.id,
      session.id
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.authTokenService.hashRefreshToken(refreshToken),
        expiresAt
      }
    });

    return {
      user: this.usersService.toSafeUser(user),
      accessToken,
      refreshToken
    };
  }

  async getMe(userId: string) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException("Invalid token");
    }

    return {
      user: this.usersService.toSafeUser(user)
    };
  }

  async refresh(dto: RefreshTokenDto) {
    const payload = this.authTokenService.verifyRefreshToken(dto.refreshToken);
    const tokenHash = this.authTokenService.hashRefreshToken(dto.refreshToken);
    const now = new Date();
    const existingRefreshToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash }
    });

    if (
      !existingRefreshToken ||
      existingRefreshToken.userId !== payload.sub ||
      existingRefreshToken.revokedAt ||
      existingRefreshToken.expiresAt <= now
    ) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const session = await this.prisma.userSession.findFirst({
      where: {
        id: payload.sessionId,
        userId: payload.sub,
        status: UserSessionStatus.ACTIVE,
        revokedAt: null,
        expiresAt: {
          gt: now
        }
      },
      include: {
        user: true
      }
    });

    if (!session || !isUserAllowedToAuthenticate(session.user)) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const expiresAt = this.authTokenService.getRefreshTokenExpiresAt();
    const accessToken = this.authTokenService.signAccessToken(
      session.userId,
      session.id
    );
    const refreshToken = this.authTokenService.signRefreshToken(
      session.userId,
      session.id
    );

    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: existingRefreshToken.id },
        data: { revokedAt: now }
      }),
      this.prisma.refreshToken.create({
        data: {
          userId: session.userId,
          tokenHash: this.authTokenService.hashRefreshToken(refreshToken),
          expiresAt
        }
      }),
      this.prisma.userSession.update({
        where: { id: session.id },
        data: { expiresAt }
      })
    ]);

    return {
      user: this.usersService.toSafeUser(session.user),
      accessToken,
      refreshToken
    };
  }

  async logout(dto: LogoutDto) {
    const payload = this.authTokenService.verifyRefreshToken(dto.refreshToken);
    const tokenHash = this.authTokenService.hashRefreshToken(dto.refreshToken);
    const refreshToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash }
    });

    if (!refreshToken || refreshToken.userId !== payload.sub) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: refreshToken.id },
        data: { revokedAt: refreshToken.revokedAt ?? now }
      }),
      this.prisma.userSession.updateMany({
        where: {
          id: payload.sessionId,
          userId: payload.sub,
          revokedAt: null
        },
        data: {
          status: UserSessionStatus.REVOKED,
          revokedAt: now
        }
      })
    ]);

    return {
      loggedOut: true
    };
  }

  async selectRole(userId: string, dto: SelectRoleDto) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.role) {
      throw new ConflictException("User role already selected");
    }

    const updatedUser = await this.usersService.selectRole(user.id, dto.role);

    return {
      user: this.usersService.toSafeUser(updatedUser)
    };
  }
}

function readLoginIdentifier(dto: LoginDto): string {
  const identifier = (dto.identifier ?? dto.emailOrMobile ?? dto.mobile)?.trim();

  if (!identifier) {
    throw new UnauthorizedException("Email or mobile is required");
  }

  return identifier.includes("@") ? identifier.toLowerCase() : identifier;
}
