import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { IdentityService } from './identity.service.js';
import { readSessionToken, requireBrowserOrigin } from './identity.security.js';
import { accessPolicyKey, type AuthorizedRequest } from './access.policy.js';

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly config: ConfigService,
    private readonly identity: IdentityService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policy = this.reflector.get<string>(accessPolicyKey, context.getHandler());
    if (policy === 'public') return true;
    if (!policy) throw new ForbiddenException('Esta operación no está habilitada.');
    const request = context.switchToHttp().getRequest<AuthorizedRequest>();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method ?? ''))
      requireBrowserOrigin(this.config, request);
    const token = readSessionToken(this.config, request.headers.cookie);
    const principal = await this.identity.readSession(token);
    if (!principal.permissions.includes(policy))
      throw new ForbiddenException('No tienes permiso para esta operación.');
    request.principal = principal;
    request.sessionToken = token!;
    return true;
  }
}
