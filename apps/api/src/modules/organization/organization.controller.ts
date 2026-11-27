import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { OrganizationService } from './organization.service.js';
import {
  parseCursor,
  parseParent,
  parseUnitId,
  parseUnitInput,
  parseUnitUpdate,
} from './organization.input.js';

@ApiTags('organization')
@Controller('organization/units')
export class OrganizationController {
  constructor(private readonly organization: OrganizationService) {}

  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('organization:read')
  list(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    return this.organization.list(request.sessionToken, parseCursor(query), parseParent(query));
  }

  @ApiCookieAuth('aulunivaSession')
  @Get(':id')
  @RequirePermission('organization:read')
  read(@Req() request: AuthorizedRequest, @Param('id') id: string) {
    return this.organization.read(request.sessionToken, parseUnitId(id));
  }

  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('organization:create')
  create(@Req() request: AuthorizedRequest, @Body() body: unknown) {
    return this.organization.create(request.sessionToken, parseUnitInput(body));
  }

  @ApiCookieAuth('aulunivaSession')
  @Patch(':id')
  @RequirePermission('organization:update')
  update(@Req() request: AuthorizedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.organization.update(request.sessionToken, parseUnitId(id), parseUnitUpdate(body));
  }
}
