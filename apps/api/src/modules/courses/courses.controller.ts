import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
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
import { CreateCourseDto } from './course.dto.js';
import { plain } from '../../config/validation.js';
@ApiTags('courses')
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly courses: CoursesService,
    private readonly summaries: CoursesSummaryService,
  ) {}
  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('course:read')
  list(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    return this.courses.list(request.sessionToken, parseCourseListQuery(query));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('overview')
  @RequirePermission('course:read')
  overview(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    return this.courses.overview(request.sessionToken, parseOverviewQuery(query));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('summary')
  @RequirePermission('course:read')
  summary(@Req() request: AuthorizedRequest, @Query() query: Record<string, unknown>) {
    requireEmptyCourseQuery(query);
    return this.summaries.summary(request.sessionToken);
  }
  @ApiCookieAuth('aulunivaSession')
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
  @ApiCookieAuth('aulunivaSession')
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
  @ApiCookieAuth('aulunivaSession')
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
  @ApiBody({
    type: CreateCourseDto,
    examples: {
      curso: {
        value: {
          name: 'Curso de prueba Postman',
          code: 'postman-demo',
          description: 'Curso creado manualmente para evaluación',
          subjectId: '{{subjectId}}',
          periodId: '{{periodId}}',
        },
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('course:create')
  create(
    @Req() request: AuthorizedRequest,
    @Body() body: CreateCourseDto,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(query);
    return this.courses.create(request.sessionToken, parseCourseInput(plain(body)));
  }
}
