import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter, NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { createLogger } from './config/logger.js';

async function bootstrap(): Promise<void> {
  // Explicit adapter: @nestjs/core's own lookup fails when npm nests platform-express under apps/api.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, new ExpressAdapter(), {
    bufferLogs: true,
  });
  const config = app.get(ConfigService);
  app.useLogger(
    createLogger(
      config.getOrThrow<string>('LOG_LEVEL'),
      config.get<string>('NODE_ENV') === 'production',
    ),
  );
  configureApp(app);

  const port = config.getOrThrow<number>('PORT');
  await app.listen(port);
  new Logger('Bootstrap').log(`API listening on port ${port}`);
}

void bootstrap();
