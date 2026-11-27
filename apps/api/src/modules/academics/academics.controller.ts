import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { AcademicsService } from './academics.service.js';
import {
  parsePeriod,
  parsePeriodUpdate,
  parseGroup,
  parseGroupUpdate,
  parseAcademicId,
  parseAcademicCursor,
  parseReferenceQuery,
  requireEmptyAcademicQuery,
} from './academics.input.js';
@ApiTags('academics')
@Controller('academics')
export class AcademicsController {
  constructor(private readonly service: AcademicsService) {}
  @ApiCookieAuth('aulunivaSession')
  @Get('periods')
  @RequirePermission('period:read')
  listPeriods(@Req() r: AuthorizedRequest, @Query() q: Record<string, unknown>) {
    return this.service.listPeriods(r.sessionToken, parseAcademicCursor(q));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('periods/:id')
  @RequirePermission('period:read')
  readPeriod(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    return this.service.readPeriod(r.sessionToken, parseAcademicId(id));
  }
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        name: 'Gestión de prueba',
        code: 'demo-2027',
        startsOn: '2027-02-01',
        endsOn: '2027-07-01',
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('periods')
  @RequirePermission('period:manage')
  createPeriod(
    @Req() r: AuthorizedRequest,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    return this.service.createPeriod(r.sessionToken, parsePeriod(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch('periods/:id')
  @RequirePermission('period:manage')
  updatePeriod(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    return this.service.updatePeriod(r.sessionToken, parseAcademicId(id), parsePeriodUpdate(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('groups')
  @RequirePermission('offering:read')
  listGroups(@Req() r: AuthorizedRequest, @Query() q: Record<string, unknown>) {
    return this.service.listGroups(r.sessionToken, parseAcademicCursor(q));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('groups/:id')
  @RequirePermission('offering:read')
  readGroup(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    return this.service.readGroup(r.sessionToken, parseAcademicId(id));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('groups')
  @RequirePermission('offering:manage')
  createGroup(
    @Req() r: AuthorizedRequest,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    return this.service.createGroup(r.sessionToken, parseGroup(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch('groups/:id')
  @RequirePermission('offering:manage')
  updateGroup(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    return this.service.updateGroup(r.sessionToken, parseAcademicId(id), parseGroupUpdate(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('references')
  @RequirePermission('offering:manage')
  references(@Req() r: AuthorizedRequest, @Query() q: Record<string, unknown>) {
    const input = parseReferenceQuery(q);
    return this.service.references(r.sessionToken, input.kind, input.q, input.after);
  }
}
