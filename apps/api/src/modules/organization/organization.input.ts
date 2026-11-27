import { BadRequestException } from '@nestjs/common';

export interface UnitInput {
  name: string;
  code: string;
  kind: string;
  parentId?: string | null;
}
export interface UnitUpdateInput extends UnitInput {
  version: number;
}
export function parseUnitUpdate(body: unknown): UnitUpdateInput {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !['name', 'code', 'kind', 'parentId', 'version'].includes(key))
  )
    throw new BadRequestException({
      errorCode: 'INVALID_INPUT',
      message: 'Envía nombre, código, tipo, ubicación y versión.',
    });
  const { version, ...fields } = body as Record<string, unknown>;
  if (
    !Number.isSafeInteger(version) ||
    (version as number) < 1 ||
    (version as number) >= 2147483647
  )
    throw new BadRequestException({
      errorCode: 'INVALID_INPUT',
      message: 'La versión no es válida.',
    });
  return { ...parseUnitInput(fields), version: version as number };
}
export function parseUnitInput(body: unknown): UnitInput {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !['name', 'code', 'kind', 'parentId'].includes(key))
  )
    throw new BadRequestException('Envía únicamente nombre, código, tipo y ubicación.');
  const data = body as Record<string, unknown>;
  if ([data.name, data.code, data.kind].some((value) => typeof value !== 'string'))
    throw new BadRequestException('Completa nombre, código y tipo.');
  const name = (data.name as string).trim();
  const code = (data.code as string).trim().toLowerCase();
  const kind = (data.kind as string).trim();
  if (
    name.length < 2 ||
    name.length > 160 ||
    kind.length < 2 ||
    kind.length > 60 ||
    /[\p{Cc}\p{Cf}]/u.test(name + kind)
  )
    throw new BadRequestException(
      'Nombre de 2 a 160 caracteres y tipo de 2 a 60, sin caracteres de control.',
    );
  if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(code))
    throw new BadRequestException(
      'Código de 2 a 40 caracteres: letras sin acentos, números, guion o guion bajo.',
    );
  return {
    name,
    code,
    kind,
    ...(Object.hasOwn(data, 'parentId')
      ? { parentId: data.parentId === null ? null : parseUnitId(data.parentId) }
      : {}),
  };
}

export function parseUnitId(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)
  )
    throw new BadRequestException('El identificador no es válido.');
  return value;
}

export function parseCursor(query: Record<string, unknown>): string | null {
  if (Object.keys(query).some((key) => !['after', 'parent'].includes(key)))
    throw new BadRequestException('La consulta solo admite after y parent.');
  return query.after === undefined ? null : parseUnitId(query.after);
}
export function parseParent(query: Record<string, unknown>): string | null | undefined {
  return query.parent === undefined
    ? undefined
    : query.parent === 'root'
      ? null
      : parseUnitId(query.parent);
}
