import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Body, Controller, Get, Header, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { plain } from '../../config/validation.js';
import { BrowserOriginGuard } from './browser-origin.guard.js';
import { LoginDto } from './login.dto.js';
import { ConfigService } from '@nestjs/config';
import { IdentityService } from './identity.service.js';
import { PasswordService } from './password.service.js';
import { parsePasswordChange, parsePasswordReset } from './password.input.js';
import { parseCredentials } from './identity.input.js';
import {
  readSessionToken,
  requireBrowserOrigin,
  requireSetupKey,
  sessionCookie,
} from './identity.security.js';
import { PublicRoute, RequirePermission, type AuthorizedRequest } from './access.policy.js';

type IdentityRequest = IncomingMessage & { ip?: string };

@ApiTags('identity')
@Controller('identity')
export class IdentityController {
  constructor(
    private readonly identity: IdentityService,
    private readonly config: ConfigService,
    private readonly passwords: PasswordService,
  ) {}

  @Get('setup')
  @PublicRoute()
  @Header('Cache-Control', 'no-store')
  async setup() {
    return {
      ...(await this.identity.setupStatus()),
      setupEnabled: Boolean(this.config.get<string>('SETUP_TOKEN')),
    };
  }

  @Post('administrator')
  @PublicRoute()
  @Header('Cache-Control', 'no-store')
  initialize(@Req() request: IdentityRequest, @Body() body: unknown) {
    requireBrowserOrigin(this.config, request);
    requireSetupKey(this.config, request.headers.authorization);
    return this.identity.createAdministrator(
      parseCredentials(body, true),
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
    );
  }

  @ApiBody({ type: LoginDto })
  @Post('login')
  @PublicRoute()
  @UseGuards(BrowserOriginGuard)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async login(
    @Req() request: IdentityRequest,
    @Res({ passthrough: true }) response: ServerResponse,
    @Body() body: LoginDto,
  ) {
    const token = await this.identity.login(
      parseCredentials(plain(body)),
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
      readSessionToken(this.config, request.headers.cookie),
    );
    response.setHeader('Set-Cookie', sessionCookie(this.config, token));
    return { signedIn: true };
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('session')
  @RequirePermission('session:read')
  @Header('Cache-Control', 'no-store')
  session(@Req() request: AuthorizedRequest) {
    return request.principal;
  }

  @ApiCookieAuth('aulunivaSession')
  @Post('password')
  @RequirePermission('session:read')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  changePassword(@Req() request: AuthorizedRequest & { ip?: string }, @Body() body: unknown) {
    return this.passwords.change(
      request.sessionToken,
      request.principal.user.id,
      parsePasswordChange(body),
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
    );
  }

  @Post('password-reset')
  @PublicRoute()
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  resetPassword(@Req() request: IdentityRequest, @Body() body: unknown) {
    requireBrowserOrigin(this.config, request);
    return this.passwords.reset(
      parsePasswordReset(body),
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
    );
  }

  @Post('logout')
  @PublicRoute()
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async logout(
    @Req() request: IdentityRequest,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    requireBrowserOrigin(this.config, request);
    const result = await this.identity.logout(
      readSessionToken(this.config, request.headers.cookie),
    );
    response.setHeader('Set-Cookie', sessionCookie(this.config, null));
    return result;
  }
}
