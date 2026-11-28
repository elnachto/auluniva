import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IncomingMessage } from 'node:http';
import { requireBrowserOrigin } from './identity.security.js';

@Injectable()
export class BrowserOriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    requireBrowserOrigin(this.config, context.switchToHttp().getRequest<IncomingMessage>());
    return true;
  }
}
