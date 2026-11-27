'use client';
import type { ComponentProps } from 'react';
import { AdminDashboard } from './admin-dashboard';
import { PersonalHome } from './personal-home';

export function AdministratorHome(props: ComponentProps<typeof PersonalHome>) {
  if (props.session.role === 'administrator') return <AdminDashboard session={props.session} />;
  return <PersonalHome {...props} />;
}
