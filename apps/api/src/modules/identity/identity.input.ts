import { BadRequestException } from '@nestjs/common';

export interface Credentials {
  email: string;
  password: string;
}
export interface AdministratorInput extends Credentials {
  name: string;
}

export function parseCredentials(value: unknown, setup = false): AdministratorInput {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new BadRequestException('Revisa los datos de tu cuenta.');
  const input = value as Record<string, unknown>;
  const allowed = setup ? ['name', 'email', 'password'] : ['email', 'password'];
  if (Object.keys(input).some((key) => !allowed.includes(key)))
    throw new BadRequestException('La solicitud contiene campos no admitidos.');
  if (typeof input.email !== 'string' || typeof input.password !== 'string')
    throw new BadRequestException('Introduce correo y contraseña.');
  const email = input.email.trim().toLowerCase();
  if (
    email.length > 254 ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(email)
  ) {
    throw new BadRequestException('Introduce un correo válido.');
  }
  const password = input.password;
  if (
    password.length < (setup ? 15 : 1) ||
    password.length > 128 ||
    Buffer.byteLength(password, 'utf8') > 512
  ) {
    throw new BadRequestException(
      setup ? 'La contraseña debe tener entre 15 y 128 caracteres.' : 'Revisa tu contraseña.',
    );
  }
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (setup && (name.length < 2 || name.length > 160 || /[\u0000-\u001f\u007f]/.test(name))) {
    throw new BadRequestException('Tu nombre debe tener entre 2 y 160 caracteres.');
  }
  return { name, email, password };
}
