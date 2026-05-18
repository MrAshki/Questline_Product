import { Global, Module } from "@nestjs/common";

export const API_CONFIG = Symbol("API_CONFIG");
const defaultApiPort = 4000;

export type ApiConfig = {
  port: number;
  corsOrigin: string | string[];
};

function readPort(): number {
  const rawPort = process.env.PORT;
  const port = rawPort ? Number(rawPort) : defaultApiPort;

  return Number.isInteger(port) && port > 0 ? port : defaultApiPort;
}

function readCorsOrigin(): string | string[] {
  const rawOrigin = process.env.CORS_ORIGIN ?? "http://localhost:3000";
  const origins = rawOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length > 1 ? origins : origins[0] ?? rawOrigin;
}

@Global()
@Module({
  providers: [
    {
      provide: API_CONFIG,
      useFactory: (): ApiConfig => ({
        port: readPort(),
        corsOrigin: readCorsOrigin()
      })
    }
  ],
  exports: [API_CONFIG]
})
export class ApiConfigModule {}
