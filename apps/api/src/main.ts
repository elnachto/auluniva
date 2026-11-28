import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cookieName } from './modules/identity/identity.security.js';
import { withProblemResponses } from './config/openapi.js';
import { ProblemDetails } from './config/problem-details.js';
import { corsOptions } from './config/cors.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  if (config.get<boolean>('TRUST_PROXY')) app.set('trust proxy', 1);
  app.enableCors(corsOptions(config.getOrThrow<string>('WEB_ORIGIN')));
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
  if (config.get<boolean>('SWAGGER_ENABLED')) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Auluniva API')
        .setVersion('0.1.0')
        .setDescription(
          'Sesión opaca en cookie HttpOnly. Inicia sesión con POST /api/v1/identity/login; el navegador conserva la cookie. Las mutaciones exigen Origin igual a WEB_ORIGIN y X-Auluniva-Client: web. No existe un token CSRF separado. Abre esta documentación desde el origen web para usar Probar. Los permisos por curso se comprueban de nuevo en servidor. Los ejemplos de cuerpos están en la colección Postman del repositorio.',
        )
        .addServer('/')
        .addCookieAuth(
          cookieName(config),
          {
            type: 'apiKey',
            in: 'cookie',
            description:
              'Cookie emitida por login; Secure y prefijo __Host- en producción. No se introduce un token Bearer.',
          },
          'aulunivaSession',
        )
        .build(),
      { extraModels: [ProblemDetails] },
    );
    SwaggerModule.setup('api/docs', app, withProblemResponses(document), {
      jsonDocumentUrl: '/api/docs/openapi.json',
      yamlDocumentUrl: '/api/docs/openapi.yaml',
      swaggerOptions: {
        withCredentials: true,
        requestInterceptor: (request: { headers: Record<string, string> }) => {
          request.headers['X-Auluniva-Client'] = 'web';
          return request;
        },
      },
    });
  }
  await app.listen(config.getOrThrow<number>('PORT'), config.getOrThrow<string>('HTTP_HOST'));
}

void bootstrap().catch((error: unknown) => {
  Logger.error('No fue posible iniciar la API.', error instanceof Error ? error.stack : undefined);
  process.exitCode = 1;
});
