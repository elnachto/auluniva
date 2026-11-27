export interface Institution {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}
export interface InstitutionReport {
  institution: Institution | null;
}

function validReport(value: unknown): value is InstitutionReport {
  if (!value || typeof value !== 'object' || !('institution' in value)) return false;
  const item = (value as InstitutionReport).institution;
  return (
    item === null ||
    (typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      typeof item.code === 'string' &&
      typeof item.createdAt === 'string' &&
      Number.isFinite(Date.parse(item.createdAt)))
  );
}

export async function readInstitution(signal: AbortSignal): Promise<InstitutionReport> {
  const response = await fetch('/api/v1/installation/institution', {
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
  });
  if (!response.ok)
    throw new Error(
      'No se pudo consultar la institución. Comprueba los servicios y las migraciones.',
    );
  const value: unknown = await response.json();
  if (!validReport(value)) throw new Error('El servicio devolvió una respuesta inesperada.');
  return value;
}

export async function initializeInstitution(
  name: string,
  code: string,
  token: string,
): Promise<Institution> {
  let response: Response;
  try {
    response = await fetch('/api/v1/installation/institution', {
      method: 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, code }),
    });
  } catch {
    throw new Error(
      'No se recibió la confirmación. Vuelve a consultar antes de intentar guardar otra vez.',
    );
  }
  if (response.status === 401) throw new Error('La clave de instalación no es válida.');
  if (response.status === 409)
    throw new Error('Esta instalación ya tiene una institución. Pulsa «Volver a consultar».');
  if (response.status === 400) throw new Error('Revisa el nombre y el código de la institución.');
  if (!response.ok)
    throw new Error(
      'No se pudo guardar. Comprueba la clave configurada en el servidor, la base y sus migraciones.',
    );
  const value: unknown = await response.json();
  if (!validReport(value) || !value.institution)
    throw new Error('No se recibió una confirmación válida. Vuelve a consultar.');
  return value.institution;
}
