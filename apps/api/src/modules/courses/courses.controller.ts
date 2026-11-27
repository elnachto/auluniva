import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { CoursesService } from './courses.service.js';
import { CoursesSummaryService } from './courses-summary.service.js';
import {
  parseCourseListQuery,
  parseCourseId,
  parseCourseInput,
  parseCourseUpdate,
  parseOverviewQuery,
  requireEmptyCourseQuery,
} from './course.input.js';
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly courses: CoursesService,
    private readonly summaries: CoursesSummaryService,
  ) {}
  @Get()
  @RequirePermission('course:read')
  list(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    return this.courses.list(request.sessionToken, parseCourseListQuery(query));
  }
  @Get('overview')
  @RequirePermission('course:read')
  overview(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    return this.courses.overview(request.sessionToken, parseOverviewQuery(query));
  }
  @Get('summary')
  @RequirePermission('course:read')
  summary(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    requireEmptyCourseQuery(query);
    return this.summaries.summary(request.sessionToken);
  }
  @Get(':id')
  @RequirePermission('course:read')
  read(
    @Req() request: AuthorizedRequest,
    @Param('id') id: string,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(query);
    return this.courses.read(request.sessionToken, parseCourseId(id));
  }
  @Get(':id/student-preview')
  @RequirePermission('course:preview')
  async preview(
    @Req() request: AuthorizedRequest,
    @Param('id') id: string,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(query);
    // Vista de lectura del mismo contenido; no cambia rol, cuenta ni alcance autorizado.
    return {
      ...(await this.courses.read(request.sessionToken, parseCourseId(id))),
      view: 'student-preview',
    };
  }
  @Patch(':id')
  @RequirePermission('course:update')
  update(
    @Req() request: AuthorizedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(query);
    return this.courses.update(request.sessionToken, parseCourseId(id), parseCourseUpdate(body));
  }
  @Post()
  @RequirePermission('course:create')
  create(
    @Req() request: AuthorizedRequest,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(query);
    return this.courses.create(request.sessionToken, parseCourseInput(body));
  }
}
