import { createHmac, createHash, randomUUID, timingSafeEqual } from "node:crypto";
import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException
} from "@nestjs/common";

type TokenType = "access" | "refresh";

export type AuthTokenPayload = {
  sub: string;
  sessionId: string;
  type: TokenType;
  jti?: string;
  iat: number;
  exp: number;
};

type JwtHeader = {
  alg: "HS256";
  typ: "JWT";
};

const defaultAccessExpiresIn = "15m";
const defaultRefreshExpiresIn = "30d";

@Injectable()
export class AuthTokenService {
  private readonly accessExpiresIn =
    process.env.JWT_ACCESS_EXPIRES_IN ?? defaultAccessExpiresIn;
  private readonly refreshExpiresIn =
    process.env.JWT_REFRESH_EXPIRES_IN ?? defaultRefreshExpiresIn;

  signAccessToken(userId: string, sessionId: string): string {
    return this.signToken(
      {
        sub: userId,
        sessionId,
        type: "access"
      },
      readRequiredEnv("JWT_SECRET"),
      this.accessExpiresIn
    );
  }

  signRefreshToken(userId: string, sessionId: string): string {
    return this.signToken(
      {
        sub: userId,
        sessionId,
        type: "refresh",
        jti: randomUUID()
      },
      readRequiredEnv("JWT_REFRESH_SECRET"),
      this.refreshExpiresIn
    );
  }

  verifyAccessToken(token: string): AuthTokenPayload {
    return this.verifyToken(token, readRequiredEnv("JWT_SECRET"), "access");
  }

  verifyRefreshToken(token: string): AuthTokenPayload {
    return this.verifyToken(
      token,
      readRequiredEnv("JWT_REFRESH_SECRET"),
      "refresh"
    );
  }

  hashRefreshToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  getRefreshTokenExpiresAt(): Date {
    return new Date(Date.now() + parseExpiresIn(this.refreshExpiresIn) * 1000);
  }

  private signToken(
    payload: Omit<AuthTokenPayload, "iat" | "exp">,
    secret: string,
    expiresIn: string
  ): string {
    const issuedAt = Math.floor(Date.now() / 1000);
    const fullPayload: AuthTokenPayload = {
      ...payload,
      iat: issuedAt,
      exp: issuedAt + parseExpiresIn(expiresIn)
    };
    const encodedHeader = base64UrlEncode(
      JSON.stringify({ alg: "HS256", typ: "JWT" } satisfies JwtHeader)
    );
    const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
    const signature = sign(`${encodedHeader}.${encodedPayload}`, secret);

    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  private verifyToken(
    token: string,
    secret: string,
    expectedType: TokenType
  ): AuthTokenPayload {
    const [encodedHeader, encodedPayload, signature] = token.split(".");

    if (!encodedHeader || !encodedPayload || !signature) {
      throw new UnauthorizedException("Invalid token");
    }

    const expectedSignature = sign(`${encodedHeader}.${encodedPayload}`, secret);

    if (!safeEqual(signature, expectedSignature)) {
      throw new UnauthorizedException("Invalid token");
    }

    const header = parseJson<JwtHeader>(base64UrlDecode(encodedHeader));

    if (header.alg !== "HS256" || header.typ !== "JWT") {
      throw new UnauthorizedException("Invalid token");
    }

    const payload = parseJson<AuthTokenPayload>(base64UrlDecode(encodedPayload));
    const now = Math.floor(Date.now() / 1000);

    if (
      payload.type !== expectedType ||
      !payload.sub ||
      !payload.sessionId ||
      !payload.iat ||
      !payload.exp ||
      payload.exp <= now
    ) {
      throw new UnauthorizedException("Invalid token");
    }

    return payload;
  }
}

function readRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new InternalServerErrorException(
      `${name} is required for auth token support`
    );
  }

  return value;
}

function parseExpiresIn(value: string): number {
  const match = value.match(/^(\d+)([smhd])$/);

  if (!match) {
    throw new InternalServerErrorException(`Invalid JWT expiry value: ${value}`);
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60
  };

  return amount * multipliers[unit];
}

function sign(input: string, secret: string): string {
  return createHmac("sha256", secret).update(input).digest("base64url");
}

function safeEqual(value: string, expectedValue: string): boolean {
  const valueBuffer = Buffer.from(value);
  const expectedBuffer = Buffer.from(expectedValue);

  return (
    valueBuffer.length === expectedBuffer.length &&
    timingSafeEqual(valueBuffer, expectedBuffer)
  );
}

function base64UrlEncode(value: string): string {
  return Buffer.from(value).toString("base64url");
}

function base64UrlDecode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function parseJson<T>(value: string): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new UnauthorizedException("Invalid token");
  }
}
