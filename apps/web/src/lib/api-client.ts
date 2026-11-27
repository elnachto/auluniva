export interface InstallationReport {
  api: 'available' | 'unreachable' | 'unknown';
  database: 'available' | 'unavailable' | 'unknown';
  checkedAt: string | null;
  message: string;
}

function isReadinessReport(value: unknown): value is {
  api: 'available';
  database: 'available' | 'unavailable';
  checkedAt: string;
} {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.api === 'available' &&
    ['available', 'unavailable'].includes(String(candidate.database)) &&
    typeof candidate.checkedAt === 'string' &&
    Number.isFinite(Date.parse(candidate.checkedAt))
  );
}

export async function readInstallationStatus(signal: AbortSignal): Promise<InstallationReport> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  if (signal.aborted) controller.abort();
  const timeout = setTimeout(abort, 6000);

  try {
    const response = await fetch('/api/v1/health/ready', {
      cache: 'no-store',
      signal: controller.signal,
    });

    if (![200, 503].includes(response.status)) {
      return {
        api: 'unknown',
        database: 'unknown',
        checkedAt: null,
        message: 'No se pudo confirmar el estado del servicio. Comprueba que la API esté iniciada.',
      };
    }

    const payload: unknown = await response.json();
    if (
      !isReadinessReport(payload) ||
      (response.status === 200 && payload.database !== 'available') ||
      (response.status === 503 && payload.database !== 'unavailable')
    ) {
      return {
        api: 'unknown',
        database: 'unknown',
        checkedAt: null,
        message: 'El servicio devolvió una respuesta inesperada. Revisa la terminal de la API.',
      };
    }

    return {
      ...payload,
      message:
        payload.database === 'available'
          ? 'La conexión con el servicio y la base de datos está comprobada.'
          : 'El servicio responde, pero la base de datos no está disponible.',
    };
  } catch {
    return {
      api: 'unreachable',
      database: 'unknown',
      checkedAt: null,
      message:
        'No se recibió una respuesta válida a tiempo. Comprueba los servicios y vuelve a intentarlo.',
    };
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}
