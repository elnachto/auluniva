import { loginLocation } from './session-navigation.ts';

export interface ShellSessionSnapshot {
  access: boolean;
  pathname: string;
  loading: boolean;
  role: 'administrator' | 'staff' | 'student' | null;
  hasSession: boolean;
  hasError: boolean;
}

export interface ShellSessionDecision {
  checking: boolean;
  redirectTo: string | null;
}

export function shellSessionState(input: ShellSessionSnapshot): ShellSessionDecision {
  if (input.access) {
    return { checking: false, redirectTo: null };
  }
  if (!input.hasSession) {
    if (input.loading) {
      return { checking: true, redirectTo: null };
    }
    if (input.hasError) {
      return { checking: false, redirectTo: null };
    }
    return { checking: false, redirectTo: loginLocation(input.pathname) };
  }
  if (input.pathname === '/cuenta') {
    return { checking: false, redirectTo: null };
  }
  if (input.role === 'student' && !input.pathname.startsWith('/aula')) {
    return { checking: false, redirectTo: '/aula' };
  }
  if (input.role !== 'student' && input.pathname.startsWith('/aula')) {
    return { checking: false, redirectTo: '/administracion' };
  }
  return { checking: false, redirectTo: null };
}
