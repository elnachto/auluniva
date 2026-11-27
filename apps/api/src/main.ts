import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
  await app.listen(
    config.getOrThrow<number>('PORT'),
    config.getOrThrow<string>('HTTP_HOST'),
  );
}

void bootstrap().catch((error: unknown) => {
  Logger.error(
    'No fue posible iniciar la API.',
    error instanceof Error ? error.stack : undefined,
  );
  process.exitCode = 1;
});
