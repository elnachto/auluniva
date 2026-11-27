import { SetMetadata } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import type { IdentityService } from './identity.service.js';

export const accessPolicyKey = 'auluniva:access';
export const administratorPermissions = [
  'session:read',
  'organization:read',
  'organization:create',
  'organization:update',
  'organization:reparent',
  'appearance:read',
  'appearance:update',
  'course:read',
  'course:create',
  'course:preview',
  'responsibility:read',
  'responsibility:manage',
  'teacher:read',
  'teacher:manage',
  'subject:read',
  'subject:create',
  'subject:update',
  'period:read',
  'period:manage',
  'offering:read',
  'offering:manage',
  'teaching:read',
  'teaching:manage',
  'course:update',
  'announcement:manage',
  'assignment:manage',
  'submission:review',
  'submission:feedback',
  'submission:grade',
  'quiz:manage',
  'quiz:grade',
  'course:structure',
  'student:read',
  'student:manage',
  'group:members:read',
  'group:members:manage',
  'group:enrollment:manage',
] as const;
export type Permission = (typeof administratorPermissions)[number] | 'submission:write';
export const PublicRoute = () => SetMetadata(accessPolicyKey, 'public');
export const RequirePermission = (permission: Permission) =>
  SetMetadata(accessPolicyKey, permission);
export type AuthorizedRequest = IncomingMessage & {
  sessionToken: string;
  principal: Awaited<ReturnType<IdentityService['readSession']>>;
};

// No comodín de administrador: cada acción nueva necesita una concesión explícita.
export function permits(role: string, permission: string): boolean {
  return (
    role === 'administrator' && (administratorPermissions as readonly string[]).includes(permission)
  );
}
