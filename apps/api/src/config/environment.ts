export function validateEnvironment(input: Record<string, unknown>): Record<string, unknown> {
  const port = Number(input.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT debe ser un puerto válido.');
  }

  const host = String(input.HTTP_HOST ?? '127.0.0.1').trim();
  if (!host) {
    throw new Error('HTTP_HOST no puede estar vacío.');
  }

  const databaseUrl = String(input.DATABASE_URL ?? '').trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL debe ser una URL de PostgreSQL válida.');
  }
  if (
    !['postgres:', 'postgresql:'].includes(parsedUrl.protocol) ||
    !parsedUrl.hostname ||
    parsedUrl.pathname.length < 2
  ) {
    throw new Error('DATABASE_URL debe indicar servidor y base de datos PostgreSQL.');
  }

  const setupToken = String(input.SETUP_TOKEN ?? '').trim();
  if (setupToken && !/^[A-Za-z0-9_-]{32,128}$/.test(setupToken)) {
    throw new Error(
      'SETUP_TOKEN debe ser una clave aleatoria de 32 a 128 caracteres alfanuméricos, guiones o guiones bajos.',
    );
  }
  const webOrigin = String(input.WEB_ORIGIN ?? 'http://127.0.0.1:3000').trim();
  let web: URL;
  try {
    web = new URL(webOrigin);
  } catch {
    throw new Error('WEB_ORIGIN debe ser un origen HTTP válido.');
  }
  if (
    !['http:', 'https:'].includes(web.protocol) ||
    web.username ||
    web.password ||
    web.pathname !== '/' ||
    web.search ||
    web.hash
  ) {
    throw new Error('WEB_ORIGIN debe indicar solo el origen del sitio.');
  }
  if (input.NODE_ENV === 'production' && web.protocol !== 'https:')
    throw new Error('WEB_ORIGIN requiere HTTPS en producción.');
  const swagger = input.SWAGGER_ENABLED ?? (input.NODE_ENV === 'production' ? 'false' : 'true');
  if (!['true', 'false'].includes(String(swagger)))
    throw new Error('SWAGGER_ENABLED debe ser true o false.');
  const trustProxy = String(input.TRUST_PROXY ?? 'false');
  if (!['true', 'false'].includes(trustProxy))
    throw new Error('TRUST_PROXY debe ser true o false.');
  return {
    ...input,
    PORT: port,
    HTTP_HOST: host,
    DATABASE_URL: databaseUrl,
    SETUP_TOKEN: setupToken,
    WEB_ORIGIN: web.origin,
    SWAGGER_ENABLED: String(swagger) === 'true',
    TRUST_PROXY: trustProxy === 'true',
  };
}
