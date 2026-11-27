import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IncomingMessage } from 'node:http';
import {
  PublicRoute,
  RequirePermission,
  type AuthorizedRequest,
} from '../identity/access.policy.js';
import { requireBrowserOrigin } from '../identity/identity.security.js';
import { parseUnitId } from '../organization/organization.input.js';
import {
  parseActivation,
  parseInvitation,
  parseResponsibilityQuery,
  parseResponsibilityUpdate,
  parseVersion,
} from './responsibilities.input.js';
import { ResponsibilitiesService } from './responsibilities.service.js';

@ApiTags('responsibilities')
@Controller('responsibilities')
export class ResponsibilitiesController {
  constructor(
    private readonly service: ResponsibilitiesService,
    private readonly config: ConfigService,
  ) {}
  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('responsibility:read')
  list(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    const { unitId, after } = parseResponsibilityQuery(query);
    return this.service.list(request.sessionToken, unitId, after);
  }
  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('responsibility:manage')
  invite(@Req() request: AuthorizedRequest, @Body() body: unknown) {
    return this.service.invite(request.sessionToken, parseInvitation(body));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch(':id')
  @RequirePermission('responsibility:manage')
  update(@Req() request: AuthorizedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.update(
      request.sessionToken,
      parseUnitId(id),
      parseResponsibilityUpdate(body),
    );
  }
  @ApiCookieAuth('aulunivaSession')
  @Post(':id/invitation')
  @HttpCode(200)
  @RequirePermission('responsibility:manage')
  reissue(@Req() request: AuthorizedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.reissue(request.sessionToken, parseUnitId(id), parseVersion(body));
  }
  @Post('activate')
  @HttpCode(200)
  @PublicRoute()
  activate(@Req() request: IncomingMessage & { ip?: string }, @Body() body: unknown) {
    requireBrowserOrigin(this.config, request);
    const input = parseActivation(body);
    return this.service.activate(
      input.token,
      input.password,
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
    );
  }
}
