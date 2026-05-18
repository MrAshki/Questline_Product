import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus
} from "@nestjs/common";
import type { Request, Response } from "express";

type ApiErrorResponse = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    timestamp: string;
    path: string;
  };
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : undefined;

    response.status(status).json({
      success: false,
      error: {
        code: this.getErrorCode(status),
        message: this.getErrorMessage(exceptionResponse, status),
        details: this.getErrorDetails(exceptionResponse)
      },
      meta: {
        timestamp: new Date().toISOString(),
        path: request.url
      }
    } satisfies ApiErrorResponse);
  }

  private getErrorCode(status: number): string {
    return `HTTP_${status}`;
  }

  private getErrorMessage(
    exceptionResponse: string | object | undefined,
    status: number
  ): string {
    if (typeof exceptionResponse === "string") {
      return exceptionResponse;
    }

    if (
      exceptionResponse &&
      "message" in exceptionResponse &&
      typeof exceptionResponse.message === "string"
    ) {
      return exceptionResponse.message;
    }

    return status === HttpStatus.INTERNAL_SERVER_ERROR
      ? "Internal server error"
      : "Request failed";
  }

  private getErrorDetails(exceptionResponse: string | object | undefined) {
    if (
      exceptionResponse &&
      typeof exceptionResponse === "object" &&
      "message" in exceptionResponse &&
      Array.isArray(exceptionResponse.message)
    ) {
      return exceptionResponse.message;
    }

    return undefined;
  }
}
