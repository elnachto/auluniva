import { BadRequestException } from '@nestjs/common';
import { parseUnitId } from '../organization/organization.input.js';

export const capabilities = [
  'organization:read',
  'organization:update',
  'organization:create',
  'teacher:read',
  'teacher:manage',
] as const;
export interface ResponsibilityInput {
  unitId: string;
  title: string;
  capabilities: string[];
  includeDescendants: boolean;
}
export interface InvitationInput extends ResponsibilityInput {
  name: string;
  email: string;
}
export interface ResponsibilityUpdate extends ResponsibilityInput {
  active: boolean;
  version: number;
}
const invalid = () =>
  new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'La asignación no es válida.' });
function fields(body: unknown, keys: string[]): Record<string, unknown> {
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
function assignment(data: Record<string, unknown>): ResponsibilityInput {
  if (
    typeof data.includeDescendants !== 'boolean' ||
    !Array.isArray(data.capabilities) ||
    data.capabilities.length > capabilities.length ||
    !data.capabilities.includes('organization:read') ||
    data.capabilities.some((value) => !capabilities.includes(value)) ||
    new Set(data.capabilities).size !== data.capabilities.length ||
    (data.capabilities.includes('organization:create') && !data.includeDescendants) ||
    (data.capabilities.includes('teacher:manage') && !data.capabilities.includes('teacher:read'))
  )
    throw invalid();
  return {
    unitId: parseUnitId(data.unitId),
    title: text(data.title, 2, 100),
    capabilities: [...data.capabilities].sort(),
    includeDescendants: data.includeDescendants,
  };
}
export function parseInvitation(body: unknown): InvitationInput {
  const data = fields(body, [
    'unitId',
    'title',
    'capabilities',
    'includeDescendants',
    'name',
    'email',
  ]);
  const email = text(data.email, 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw invalid();
  return { ...assignment(data), name: text(data.name, 2, 160), email };
}
export function parseVersion(body: unknown) {
  const data = fields(body, ['version']);
  if (
    !Number.isSafeInteger(data.version) ||
    (data.version as number) < 1 ||
    (data.version as number) >= 2147483647
  )
    throw invalid();
  return data.version as number;
}
export function parseResponsibilityUpdate(body: unknown): ResponsibilityUpdate {
  const data = fields(body, [
    'unitId',
    'title',
    'capabilities',
    'includeDescendants',
    'active',
    'version',
  ]);
  if (typeof data.active !== 'boolean') throw invalid();
  return {
    ...assignment(data),
    active: data.active,
    version: parseVersion({ version: data.version }),
  };
}
export function parseResponsibilityQuery(query: Record<string, unknown>) {
  fields(query, ['unitId', 'after']);
  return {
    unitId: parseUnitId(query.unitId),
    after: query.after === undefined ? null : parseUnitId(query.after),
  };
}
export function parseActivation(body: unknown) {
  const data = fields(body, ['token', 'password']);
  if (
    typeof data.token !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(data.token) ||
    typeof data.password !== 'string' ||
    data.password.length < 15 ||
    data.password.length > 128 ||
    Buffer.byteLength(data.password, 'utf8') > 512
  )
    throw invalid();
  return { token: data.token, password: data.password };
}
