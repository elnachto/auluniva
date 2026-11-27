import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { parseCourseId, requireEmptyCourseQuery } from '../courses/course.input.js';
import { assignmentQuery } from '../assignments/assignment.input.js';
import { layoutInput, unitInput, moveInput } from './course-structure.input.js';
import { CourseStructureService } from './course-structure.service.js';
@ApiTags('course-structure')
@Controller('courses/:courseId')
export class CourseStructureController {
  constructor(private readonly service: CourseStructureService) {}
  @ApiCookieAuth('aulunivaSession')
  @Get('structure')
  @RequirePermission('course:read')
  read(
    @Req() r: AuthorizedRequest,
    @Param('courseId') id: string,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.readLayout(r.sessionToken, parseCourseId(id));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch('structure')
  @RequirePermission('course:structure')
  layout(
    @Req() r: AuthorizedRequest,
    @Param('courseId') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.saveLayout(r.sessionToken, parseCourseId(id), layoutInput(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('units')
  @RequirePermission('course:read')
  units(
    @Req() r: AuthorizedRequest,
    @Param('courseId') id: string,
    @Query() q: Record<string, unknown>,
  ) {
    const v = assignmentQuery(q);
    return this.service.listUnits(r.sessionToken, parseCourseId(id), v.after, v.publishedOnly);
  }
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        title: 'Unidad de prueba',
        content: '<p>Lectura con <strong>formato</strong>.</p>',
        format: 'html',
        state: 'draft',
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('units')
  @RequirePermission('course:structure')
  create(
    @Req() r: AuthorizedRequest,
    @Param('courseId') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.createUnit(r.sessionToken, parseCourseId(id), unitInput(b));
  }
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        title: 'Unidad de prueba',
        content: '<p>Contenido actualizado.</p>',
        format: 'html',
        state: 'published',
        version: 1,
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Patch('units/:unitId')
  @RequirePermission('course:structure')
  update(
    @Req() r: AuthorizedRequest,
    @Param('courseId') id: string,
    @Param('unitId') unitId: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.updateUnit(
      r.sessionToken,
      parseCourseId(id),
      parseCourseId(unitId),
      unitInput(b, true),
    );
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('units/:unitId/move')
  @HttpCode(200)
  @RequirePermission('course:structure')
  move(
    @Req() r: AuthorizedRequest,
    @Param('courseId') id: string,
    @Param('unitId') unitId: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.moveUnit(
      r.sessionToken,
      parseCourseId(id),
      parseCourseId(unitId),
      moveInput(b),
    );
  }
}
