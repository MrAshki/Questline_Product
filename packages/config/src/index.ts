export const defaultApiPort = 4000;

export function readOptionalEnv(name: string): string | undefined {
  return process.env[name];
}
