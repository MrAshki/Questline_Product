import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from "@nestjs/common";
import { UserSessionStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuthTokenService } from "./auth-token.service";
import type { AuthRequest } from "./auth-request";
import { isUserAllowedToAuthenticate } from "./auth-user.util";
import { UsersService } from "../users/users.service";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authTokenService: AuthTokenService,
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const token = readBearerToken(request.headers.authorization);
    const payload = this.authTokenService.verifyAccessToken(token);
    const session = await this.prisma.userSession.findFirst({
      where: {
        id: payload.sessionId,
        userId: payload.sub,
        status: UserSessionStatus.ACTIVE,
        revokedAt: null,
        expiresAt: {
          gt: new Date()
        }
      },
      include: {
        user: true
      }
    });

    if (!session || !isUserAllowedToAuthenticate(session.user)) {
      throw new UnauthorizedException("Invalid token");
    }

    request.auth = {
      user: this.usersService.toSafeUser(session.user),
      sessionId: session.id
    };

    return true;
  }
}

function readBearerToken(authorizationHeader: string | undefined): string {
  const [scheme, token] = authorizationHeader?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    throw new UnauthorizedException("Missing bearer token");
  }

  return token;
}
