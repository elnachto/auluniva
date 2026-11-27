import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { parseUnitId } from '../organization/organization.input.js';
import { parseTeacher, parseTeacherQuery, parseTeacherUpdate } from './teachers.input.js';
import { TeachersService } from './teachers.service.js';
@ApiTags('teachers')
@Controller('teachers')
export class TeachersController {
  constructor(private readonly service: TeachersService) {}
  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('teacher:read')
  list(@Req() req: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    const { unitId, after } = parseTeacherQuery(query);
    return this.service.list(req.sessionToken, unitId, after);
  }
  @ApiCookieAuth('aulunivaSession')
  @Get(':id')
  @RequirePermission('teacher:read')
  read(@Req() req: AuthorizedRequest, @Param('id') id: string) {
    return this.service.read(req.sessionToken, parseUnitId(id));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('teacher:manage')
  create(@Req() req: AuthorizedRequest, @Body() body: unknown) {
    return this.service.create(req.sessionToken, parseTeacher(body));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch(':id')
  @RequirePermission('teacher:manage')
  update(@Req() req: AuthorizedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.update(req.sessionToken, parseUnitId(id), parseTeacherUpdate(body));
  }
}
