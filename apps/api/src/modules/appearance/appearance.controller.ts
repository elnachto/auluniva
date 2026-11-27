import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { Body, Controller, Get, Patch, Post, Query, Req } from '@nestjs/common';
import {
  PublicRoute,
  RequirePermission,
  type AuthorizedRequest,
} from '../identity/access.policy.js';
import { AppearanceService } from './appearance.service.js';
import {
  parseAppearance,
  parseStudioDraft,
  parseStudioVersion,
  parseRevisionQuery,
  requireEmptyQuery,
} from './appearance.input.js';
@ApiTags('appearance')
@Controller('appearance')
export class AppearanceController {
  constructor(private readonly appearance: AppearanceService) {}
  @Get()
  @PublicRoute()
  readPublic(@Query() query: Record<string, unknown>) {
    requireEmptyQuery(query);
    return this.appearance.readPublic();
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('manage')
  @RequirePermission('appearance:read')
  read(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    requireEmptyQuery(query);
    return this.appearance.read(request.principal.institution.id);
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch()
  @RequirePermission('appearance:update')
  update(
    @Req() request: AuthorizedRequest,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyQuery(query);
    return this.appearance.update(request.sessionToken, parseAppearance(body));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('studio')
  @RequirePermission('appearance:read')
  studio(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    requireEmptyQuery(query);
    return this.appearance.readStudio(request.sessionToken);
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('revisions')
  @RequirePermission('appearance:read')
  revisions(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    return this.appearance.revisions(request.sessionToken, parseRevisionQuery(query));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch('draft')
  @RequirePermission('appearance:update')
  draft(
    @Req() request: AuthorizedRequest,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyQuery(query);
    return this.appearance.saveDraft(request.sessionToken, parseStudioDraft(body));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('draft/discard')
  @RequirePermission('appearance:update')
  discard(
    @Req() request: AuthorizedRequest,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyQuery(query);
    return this.appearance.discardDraft(request.sessionToken, parseStudioVersion(body));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('draft/publish')
  @RequirePermission('appearance:update')
  publish(
    @Req() request: AuthorizedRequest,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyQuery(query);
    return this.appearance.publishDraft(request.sessionToken, parseStudioVersion(body));
  }
}
