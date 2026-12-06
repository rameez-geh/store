import { ConsoleLogger, LogLevel } from '@nestjs/common';

const LEVELS: Record<string, LogLevel[]> = {
  debug: ['fatal', 'error', 'warn', 'log', 'debug'],
  info: ['fatal', 'error', 'warn', 'log'],
  warn: ['fatal', 'error', 'warn'],
  error: ['fatal', 'error'],
};

// JSON lines in production so logs can be shipped and searched.
// Never pass request bodies, headers, or tokens to the logger.
export function createLogger(level: string, production: boolean): ConsoleLogger {
  return new ConsoleLogger({
    logLevels: LEVELS[level] ?? LEVELS.info,
    json: production,
    colors: !production,
  });
}
