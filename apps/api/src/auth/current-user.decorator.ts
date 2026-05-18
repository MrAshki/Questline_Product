import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { AuthRequest } from "./auth-request";

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<AuthRequest>();

    return request.auth?.user;
  }
);
