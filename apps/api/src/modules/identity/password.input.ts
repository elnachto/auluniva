import { BadRequestException } from '@nestjs/common';

const invalid = () =>
  new BadRequestException({
    errorCode: 'INVALID_INPUT',
    message: 'La contraseña debe tener entre 15 y 128 caracteres y coincidir con la confirmación.',
  });

function fields(body: unknown, keys: string[]) {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !keys.includes(key))
  )
    throw invalid();
  return body as Record<string, unknown>;
}

function password(value: unknown, minimum: number) {
  if (
    typeof value !== 'string' ||
    value.length < minimum ||
    value.length > 128 ||
    Buffer.byteLength(value, 'utf8') > 512
  )
    throw invalid();
  return value;
}

function confirmed(value: unknown, confirmation: unknown) {
  const next = password(value, 15);
  if (confirmation !== next) throw invalid();
  return next;
}

export function parsePasswordChange(body: unknown) {
  const data = fields(body, ['currentPassword', 'newPassword', 'confirmation']);
  return {
    currentPassword: password(data.currentPassword, 1),
    newPassword: confirmed(data.newPassword, data.confirmation),
  };
}

export function parsePasswordReset(body: unknown) {
  const data = fields(body, ['token', 'password', 'confirmation']);
  if (typeof data.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(data.token)) throw invalid();
  return { token: data.token, password: confirmed(data.password, data.confirmation) };
}

export function requireEmptyBody(body: unknown) {
  if (body !== undefined) fields(body, []);
}
