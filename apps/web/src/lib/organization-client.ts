import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';

export interface AcademicUnit {
  id: string;
  name: string;
  code: string;
  kind: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}
export interface UnitDraft {
  name: string;
  code: string;
  kind: string;
  parentId: string | null;
}
export interface UnitPage {
  units: AcademicUnit[];
  nextCursor: string | null;
}
export class OrganizationAccessError extends UiError {
  constructor() {
    super('error.access');
  }
}

async function request(
  path: string,
  body?: Record<string, string | number | null>,
  signal?: AbortSignal,
  method = body ? 'POST' : 'GET',
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch('/api/v1/organization/units' + path, {
      method,
      cache: 'no-store',
      credentials: 'same-origin',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
        : AbortSignal.timeout(8000),
      headers: body ? { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' } : {},
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new UiError('error.unconfirmed');
  }
  reportSessionResponse(response.status, signal);
  if (response.status === 401 || response.status === 403) throw new OrganizationAccessError();
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'RESPONSIBILITY_MOVE_CONFLICT'
        ? 'responsibility.moveConflict'
        : code === 'ORGANIZATION_CYCLE'
          ? 'organization.cycle'
          : code === 'VERSION_CONFLICT'
            ? 'organization.conflict'
            : code === 'DUPLICATE_CODE'
              ? 'error.duplicateCode'
              : response.status === 400
                ? 'error.invalidInput'
                : response.status === 404
                  ? 'error.notFound'
                  : 'error.unconfirmed',
    );
  }
  return data;
}

function isUnit(value: unknown): value is AcademicUnit {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<AcademicUnit>;
  return (
    [data.id, data.name, data.code, data.kind].every((field) => typeof field === 'string') &&
    (data.parentId === null ||
      (typeof data.parentId === 'string' &&
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(data.parentId))) &&
    typeof data.createdAt === 'string' &&
    Number.isFinite(Date.parse(data.createdAt)) &&
    typeof data.updatedAt === 'string' &&
    Number.isFinite(Date.parse(data.updatedAt)) &&
    Number.isSafeInteger(data.version) &&
    data.version! > 0
  );
}

export async function readUnits(
  after: string | null,
  signal?: AbortSignal,
  parent?: string | null,
): Promise<UnitPage> {
  const query = new URLSearchParams();
  if (after) query.set('after', after);
  if (parent !== undefined) query.set('parent', parent ?? 'root');
  const data = (await request(
    query.size ? '?' + query.toString() : '',
    undefined,
    signal,
  )) as Partial<UnitPage> | null;
  if (
    !data ||
    !Array.isArray(data.units) ||
    data.units.length > 20 ||
    !data.units.every(isUnit) ||
    (data.nextCursor !== null && typeof data.nextCursor !== 'string')
  )
    throw new UiError('error.unexpected');
  return data as UnitPage;
}

export async function readUnit(id: string, signal?: AbortSignal): Promise<AcademicUnit> {
  const data = await request('/' + encodeURIComponent(id), undefined, signal);
  if (!data || typeof data !== 'object' || !('unit' in data) || !isUnit(data.unit))
    throw new UiError('error.unexpected');
  return data.unit;
}

/** Solo ancestros de la ubicación abierta; no descargar todo el organigrama. */
export async function readUnitPath(
  id: string | null,
  signal?: AbortSignal,
): Promise<AcademicUnit[]> {
  const path: AcademicUnit[] = [];
  const seen = new Set<string>();
  let currentId = id;
  while (currentId) {
    if (seen.has(currentId)) throw new UiError('error.unexpected');
    seen.add(currentId);
    const unit = await readUnit(currentId, signal);
    path.unshift(unit);
    currentId = unit.parentId;
  }
  return path;
}

export async function createUnit(input: UnitDraft): Promise<AcademicUnit> {
  const data = await request('', { ...input });
  if (!data || typeof data !== 'object' || !('unit' in data) || !isUnit(data.unit))
    throw new UiError('error.unconfirmed');
  return data.unit;
}

export async function updateUnit(
  unit: AcademicUnit,
  input: UnitDraft,
  move = true,
): Promise<AcademicUnit> {
  const { parentId, ...fields } = input;
  const data = await request(
    '/' + encodeURIComponent(unit.id),
    { ...fields, ...(move ? { parentId } : {}), version: unit.version },
    undefined,
    'PATCH',
  );
  if (!data || typeof data !== 'object' || !('unit' in data) || !isUnit(data.unit))
    throw new UiError('error.unconfirmed');
  return data.unit;
}
