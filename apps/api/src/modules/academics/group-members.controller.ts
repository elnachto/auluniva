import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { fields, accountUpdate } from '../teaching/teaching.input.js';
import {
  parseAcademicId,
  parseAcademicCursor,
  requireEmptyAcademicQuery,
} from './academics.input.js';
import { GroupMembersService } from './group-members.service.js';
import { groupEnrollmentInput } from './group-enrollment.input.js';
@ApiTags('academics')
@Controller('academics/groups/:groupId/members')
export class GroupMembersController {
  constructor(private readonly service: GroupMembersService) {}
  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('group:members:read')
  list(
    @Req() r: AuthorizedRequest,
    @Param('groupId') group: string,
    @Query() q: Record<string, unknown>,
  ) {
    return this.service.list(r.sessionToken, parseAcademicId(group), parseAcademicCursor(q));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('group:members:manage')
  add(
    @Req() r: AuthorizedRequest,
    @Param('groupId') group: string,
    @Body() body: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    const b = fields(body, ['accountId']);
    return this.service.add(r.sessionToken, parseAcademicId(group), parseAcademicId(b.accountId));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch(':id')
  @RequirePermission('group:members:manage')
  update(
    @Req() r: AuthorizedRequest,
    @Param('groupId') group: string,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    return this.service.update(
      r.sessionToken,
      parseAcademicId(group),
      parseAcademicId(id),
      accountUpdate(b),
    );
  }
  @ApiCookieAuth('aulunivaSession')
  @Post(':id/enrollment')
  @HttpCode(200)
  @RequirePermission('group:enrollment:manage')
  enroll(
    @Req() r: AuthorizedRequest,
    @Param('groupId') group: string,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyAcademicQuery(q);
    return this.service.enroll(
      r.sessionToken,
      parseAcademicId(group),
      parseAcademicId(id),
      groupEnrollmentInput(b),
    );
  }
}
