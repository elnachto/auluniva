import { BadRequestException } from '@nestjs/common';
import { parseUnitId } from '../organization/organization.input.js';
export interface TeacherInput {
  unitId: string;
  name: string;
  email: string | null;
  category: string;
}
export interface TeacherUpdate {
  name: string;
  email: string | null;
  category: string;
  active: boolean;
  version: number;
}
const invalid = () =>
  new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Revisa los datos del docente.' });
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
function text(value: unknown, min: number, max: number) {
  if (
    typeof value !== 'string' ||
    value.trim().length < min ||
    value.trim().length > max ||
    /[\p{Cc}\p{Cf}]/u.test(value)
  )
    throw invalid();
  return value.trim();
}
function profile(data: Record<string, unknown>) {
  const email = data.email === null ? null : text(data.email, 3, 254).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw invalid();
  return { name: text(data.name, 2, 160), email, category: text(data.category, 0, 100) };
}
export function parseTeacher(body: unknown): TeacherInput {
  const data = fields(body, ['unitId', 'name', 'email', 'category']);
  return { ...profile(data), unitId: parseUnitId(data.unitId) };
}
export function parseTeacherUpdate(body: unknown): TeacherUpdate {
  const data = fields(body, ['name', 'email', 'category', 'active', 'version']);
  if (
    typeof data.active !== 'boolean' ||
    !Number.isSafeInteger(data.version) ||
    (data.version as number) < 1 ||
    (data.version as number) >= 2147483647
  )
    throw invalid();
  return { ...profile(data), active: data.active, version: data.version as number };
}
export function parseTeacherQuery(query: Record<string, unknown>) {
  const data = fields(query, ['unitId', 'after']);
  return {
    unitId: parseUnitId(data.unitId),
    after: data.after === undefined ? null : parseUnitId(data.after),
  };
}
