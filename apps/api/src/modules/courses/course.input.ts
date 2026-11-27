import { BadRequestException } from '@nestjs/common';
export interface CourseInput {
  name: string;
  code: string;
  description: string;
}
export function parseCourseInput(body: unknown): CourseInput {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !['name', 'code', 'description'].includes(key))
  )
    throw new BadRequestException();
  const value = body as Record<string, unknown>;
  if (
    typeof value.name !== 'string' ||
    typeof value.code !== 'string' ||
    typeof value.description !== 'string'
  )
    throw new BadRequestException();
  const name = value.name.trim(),
    code = value.code.trim().toLowerCase(),
    description = value.description.trim();
  // Texto Unicode literal; admite saltos en descripción y caracteres de unión de otras escrituras.
  const forbidden = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
  if (
    name.length < 2 ||
    name.length > 160 ||
    description.length > 4000 ||
    forbidden.test(name) ||
    forbidden.test(description.replace(/[\n\r\t]/g, '')) ||
    !/^[a-z0-9][a-z0-9_-]{1,39}$/.test(code)
  )
    throw new BadRequestException();
  return { name, code, description };
}
export function parseCourseId(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)
  )
    throw new BadRequestException();
  return value;
}
export function parseCourseCursor(query: Record<string, unknown>): string | null {
  if (Object.keys(query).some((key) => key !== 'after')) throw new BadRequestException();
  return query.after === undefined ? null : parseCourseId(query.after);
}
export function requireEmptyCourseQuery(query: Record<string, unknown>) {
  if (Object.keys(query).length) throw new BadRequestException();
}

export interface OverviewQuery {
  after: string | null;
  q: string;
  sort: 'name' | 'code';
  favorites: string[] | null;
}
export function parseOverviewQuery(query: Record<string, unknown>): OverviewQuery {
  if (Object.keys(query).some((key) => !['after', 'q', 'sort', 'favorites'].includes(key)))
    throw new BadRequestException();
  if (
    query.q !== undefined &&
    (typeof query.q !== 'string' ||
      query.q.length > 120 ||
      /[\u0000-\u001f\u007f-\u009f]/u.test(query.q))
  )
    throw new BadRequestException();
  if (query.sort !== undefined && query.sort !== 'name' && query.sort !== 'code')
    throw new BadRequestException();
  let favorites: string[] | null = null;
  if (query.favorites !== undefined) {
    if (typeof query.favorites !== 'string' || query.favorites.length > 3699)
      throw new BadRequestException();
    favorites = query.favorites === '' ? [] : query.favorites.split(',');
    if (favorites.length > 100) throw new BadRequestException();
    favorites.forEach(parseCourseId);
  }
  return {
    after: query.after === undefined ? null : parseCourseId(query.after),
    q: (query.q as string | undefined)?.trim() ?? '',
    sort: query.sort === 'code' ? 'code' : 'name',
    favorites,
  };
}

export interface CourseUpdate {
  name: string;
  description: string;
  version: number;
}
export function parseCourseUpdate(body: unknown): CourseUpdate {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((k) => !['name', 'description', 'version'].includes(k))
  )
    throw new BadRequestException();
  const v = body as Record<string, unknown>;
  if (
    !Number.isSafeInteger(v.version) ||
    (v.version as number) < 1 ||
    (v.version as number) >= 2147483647
  )
    throw new BadRequestException();
  const text = parseCourseInput({
    name: v.name,
    description: v.description,
    code: 'validation-only',
  });
  return { name: text.name, description: text.description, version: v.version as number };
}
