import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import {
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

export const sessionLifetime = 8 * 60 * 60;
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
const dummyHash = `scrypt-v1:${Buffer.alloc(16).toString('base64url')}:${Buffer.alloc(64).toString('base64url')}`;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt-v1:${salt.toString('base64url')}:${(await derive(password, salt)).toString('base64url')}`;
}

export async function verifyPassword(
  password: string,
  stored: string | undefined,
): Promise<boolean> {
  const [version, salt, hash] = (stored ?? dummyHash).split(':');
  if (version !== 'scrypt-v1' || !salt || !hash)
    throw new Error('Formato de contraseña no admitido.');
  const expected = Buffer.from(hash, 'base64url');
  const actual = await derive(password, Buffer.from(salt, 'base64url'));
  return actual.length === expected.length && timingSafeEqual(actual, expected) && Boolean(stored);
}

export function requireSetupKey(config: ConfigService, authorization: string | undefined) {
  const token = config.get<string>('SETUP_TOKEN');
  if (!token) throw new ServiceUnavailableException('La configuración inicial está deshabilitada.');
  const actual = Buffer.from(authorization ?? '');
  const expected = Buffer.from(`Bearer ${token}`);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw new UnauthorizedException('La clave de instalación no es válida.');
}

export function requireBrowserOrigin(config: ConfigService, request: IncomingMessage) {
  if (
    request.headers.origin !== config.getOrThrow<string>('WEB_ORIGIN') ||
    request.headers['x-auluniva-client'] !== 'web'
  ) {
    throw new ForbiddenException('La solicitud debe proceder del sitio de esta instalación.');
  }
}

export const cookieName = (config: ConfigService) =>
  config.get<string>('NODE_ENV') === 'production' ? '__Host-auluniva_session' : 'auluniva_session';

export function readSessionToken(config: ConfigService, header: string | undefined): string | null {
  if (!header || header.length > 8192) return null;
  const values = header
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${cookieName(config)}=`));
  if (values.length !== 1) return null;
  const token = values[0].slice(cookieName(config).length + 1);
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

export function sessionCookie(config: ConfigService, token: string | null): string {
  return `${cookieName(config)}=${token ?? ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? sessionLifetime : 0}${config.get<string>('NODE_ENV') === 'production' ? '; Secure' : ''}`;
}
