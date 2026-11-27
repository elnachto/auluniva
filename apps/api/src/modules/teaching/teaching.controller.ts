import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IncomingMessage } from 'node:http';
import {
  PublicRoute,
  RequirePermission,
  type AuthorizedRequest,
} from '../identity/access.policy.js';
import { requireBrowserOrigin } from '../identity/identity.security.js';
import { parseCourseId, requireEmptyCourseQuery } from '../courses/course.input.js';
import { requireEmptyBody } from '../identity/password.input.js';
import { parseActivation, parseVersion } from '../responsibilities/responsibilities.input.js';
import { accountQuery, accountUpdate, fields, grantInput, inviteInput } from './teaching.input.js';
import { TeachingService } from './teaching.service.js';
@ApiTags('teaching')
@Controller('teaching')
export class TeachingController {
  constructor(
    private readonly service: TeachingService,
    private readonly config: ConfigService,
  ) {}
  @ApiCookieAuth('aulunivaSession')
  @Get('accounts')
  @RequirePermission('teaching:read')
  accounts(@Req() r: AuthorizedRequest, @Query() q: Record<string, unknown>) {
    return this.service.listAccounts(r.sessionToken, accountQuery(q));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('accounts')
  @RequirePermission('teaching:manage')
  invite(@Req() r: AuthorizedRequest, @Body() b: unknown, @Query() q: Record<string, unknown>) {
    requireEmptyCourseQuery(q);
    return this.service.invite(r.sessionToken, inviteInput(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch('accounts/:id')
  @RequirePermission('teaching:manage')
  update(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.updateAccount(r.sessionToken, parseCourseId(id), accountUpdate(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('accounts/:id/invitation')
  @HttpCode(200)
  @RequirePermission('teaching:manage')
  reissue(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.reissue(r.sessionToken, parseCourseId(id), parseVersion(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('accounts/:id/password-reset')
  @HttpCode(200)
  @RequirePermission('teaching:manage')
  resetAccess(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    requireEmptyBody(b);
    return this.service.resetAccess(r.sessionToken, parseCourseId(id));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('grants')
  @RequirePermission('teaching:read')
  grants(@Req() r: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    const q = fields(query, ['courseId', 'after']);
    return this.service.listGrants(
      r.sessionToken,
      parseCourseId(q.courseId),
      q.after === undefined ? null : parseCourseId(q.after),
    );
  }
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        accountId: '{{accountId}}',
        courseId: '{{courseId}}',
        capabilities: ['course:read'],
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('grants')
  @RequirePermission('teaching:manage')
  assign(@Req() r: AuthorizedRequest, @Body() b: unknown, @Query() q: Record<string, unknown>) {
    requireEmptyCourseQuery(q);
    const v = grantInput(b);
    return this.service.createGrant(r.sessionToken, {
      accountId: v.accountId!,
      courseId: v.courseId!,
      capabilities: v.capabilities,
    });
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch('grants/:id')
  @RequirePermission('teaching:manage')
  change(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    const v = grantInput(b, true);
    return this.service.updateGrant(r.sessionToken, parseCourseId(id), {
      active: v.active!,
      version: v.version!,
      capabilities: v.capabilities,
    });
  }
  @Post('activate') @HttpCode(200) @PublicRoute() activate(
    @Req() r: IncomingMessage & { ip?: string },
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    requireBrowserOrigin(this.config, r);
    const v = parseActivation(b);
    return this.service.activate(v.token, v.password, r.ip ?? r.socket.remoteAddress ?? 'unknown');
  }
}
