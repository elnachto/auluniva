import { BadRequestException } from '@nestjs/common';

export interface InstitutionInput {
  name: string;
  code: string;
}

export function parseInstitutionInput(value: unknown): InstitutionInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException('Introduce el nombre y código de tu institución.');
  }
  const input = value as Record<string, unknown>;
  if (Object.keys(input).some((key) => !['name', 'code'].includes(key))) {
    throw new BadRequestException('La solicitud contiene campos no admitidos.');
  }
  if (typeof input.name !== 'string' || typeof input.code !== 'string') {
    throw new BadRequestException('El nombre y código deben ser texto.');
  }
  const name = input.name.trim();
  const code = input.code.trim().toLowerCase();
  if (name.length < 3 || name.length > 160 || /[\u0000-\u001f\u007f]/.test(name)) {
    throw new BadRequestException(
      'El nombre debe tener entre 3 y 160 caracteres, sin caracteres de control.',
    );
  }
  if (!/^[a-z][a-z0-9-]{1,49}$/.test(code)) {
    throw new BadRequestException(
      'El código debe tener de 2 a 50 caracteres: empieza con una letra y usa letras sin acentos, números o guiones.',
    );
  }
  return { name, code };
}
