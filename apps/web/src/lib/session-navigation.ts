export const sessionExpiredEvent = 'auluniva:session-expired';

// Solo destinos privados conocidos; nunca navegar a una URL proporcionada sin validar.
export function privateReturnPath(value: unknown): string {
  if (typeof value !== 'string') return '/administracion';
  if (value === '/cuenta') return value;
  if (
    /^\/administracion(?:\/(?:asignaturas|organizacion|apariencia|cursos|planificacion|estudiantes))?$/.test(
      value,
    )
  )
    return value;
  if (
    /^\/administracion\/cursos\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}(?:\/vista-estudiante)?$/i.test(
      value,
    )
  )
    return value;
  if (/^\/aula(?:\/cursos(?:\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})?)?$/i.test(value))
    return value;
  return '/administracion';
}
export function loginLocation(pathname: string): string {
  return '/acceso?returnTo=' + encodeURIComponent(privateReturnPath(pathname));
}
export function reportSessionResponse(status: number, signal?: AbortSignal): void {
  if (status === 401 && !signal?.aborted && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(sessionExpiredEvent));
  }
}

export function destinationForRole(value: unknown, role: string): string {
  const path = privateReturnPath(value);
  if (path === '/cuenta') return path;
  return role === 'student'
    ? path.startsWith('/aula')
      ? path
      : '/aula'
    : path.startsWith('/aula')
      ? '/administracion'
      : path;
}
