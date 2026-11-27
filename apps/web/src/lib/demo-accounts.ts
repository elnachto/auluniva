export interface DemoAccountItem {
  id: 'student' | 'teacher' | 'admin';
  roleKey: 'demoAccounts.roleStudent' | 'demoAccounts.roleTeacher' | 'demoAccounts.roleAdmin';
  email: string;
  password: string;
}

export const DEMO_ACCOUNTS: readonly DemoAccountItem[] = [
  {
    id: 'student',
    roleKey: 'demoAccounts.roleStudent',
    email: 'ana.quispe@demo.auluniva.test',
    password: 'EstudianteDemo2026!',
  },
  {
    id: 'teacher',
    roleKey: 'demoAccounts.roleTeacher',
    email: 'docente@demo.auluniva.test',
    password: 'DocenteDemo2026!Auluniva',
  },
  {
    id: 'admin',
    roleKey: 'demoAccounts.roleAdmin',
    email: 'admin@demo.auluniva.test',
    password: 'AdminDemo2026!Auluniva',
  },
];

export function isPublicDemoAccountsEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.PUBLIC_DEMO_ACCOUNTS === 'true';
}

export function publicDemoAccounts(
  env: Record<string, string | undefined> = process.env,
): readonly DemoAccountItem[] {
  return isPublicDemoAccountsEnabled(env) ? DEMO_ACCOUNTS : [];
}
