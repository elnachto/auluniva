import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { SubjectsService } from './subjects.service.js';
import {
  parseSubjectBatch,
  parseSubjectCursor,
  parseSubjectId,
  parseSubjectInput,
  parseSubjectUpdate,
  requireEmptySubjectQuery,
} from './subjects.input.js';
@Controller('subjects')
export class SubjectsController {
  constructor(private readonly service: SubjectsService) {}
  @Get()
  @RequirePermission('subject:read')
  list(@Req() req: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    return this.service.list(req.sessionToken, parseSubjectCursor(query));
  }
  @Get(':id')
  @RequirePermission('subject:read')
  read(
    @Req() req: AuthorizedRequest,
    @Param('id') id: string,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptySubjectQuery(query);
    return this.service.read(req.sessionToken, parseSubjectId(id));
  }
  @Post()
  @RequirePermission('subject:create')
  create(
    @Req() req: AuthorizedRequest,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptySubjectQuery(query);
    return this.service.create(req.sessionToken, parseSubjectInput(body));
  }
  @Post('batch')
  @HttpCode(200)
  @RequirePermission('subject:create')
  batch(
    @Req() req: AuthorizedRequest,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptySubjectQuery(query);
    return this.service.batch(req.sessionToken, parseSubjectBatch(body));
  }
  @Patch(':id')
  @RequirePermission('subject:update')
  update(
    @Req() req: AuthorizedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptySubjectQuery(query);
    return this.service.update(req.sessionToken, parseSubjectId(id), parseSubjectUpdate(body));
  }
}
