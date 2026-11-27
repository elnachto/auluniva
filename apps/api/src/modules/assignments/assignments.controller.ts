import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { parseCourseId, requireEmptyCourseQuery } from '../courses/course.input.js';
import {
  assignmentInput,
  assignmentUpdate,
  assignmentQuery,
  assignmentUnitQuery,
} from './assignment.input.js';
import { AssignmentsService } from './assignments.service.js';
@Controller('courses/:courseId/assignments')
export class AssignmentsController {
  constructor(private readonly assignments: AssignmentsService) {}
  @Get()
  @RequirePermission('course:read')
  list(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Query() q: Record<string, unknown>,
  ) {
    const query = assignmentQuery(q);
    return this.assignments.list(
      r.sessionToken,
      parseCourseId(courseId),
      query.after,
      query.publishedOnly,
      query.unitId,
    );
  }
  @Get('unit-options')
  @RequirePermission('assignment:manage')
  unitOptions(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Query() q: Record<string, unknown>,
  ) {
    return this.assignments.unitOptions(
      r.sessionToken,
      parseCourseId(courseId),
      assignmentUnitQuery(q).after,
    );
  }
  @Post()
  @RequirePermission('assignment:manage')
  create(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Body() body: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.assignments.create(r.sessionToken, parseCourseId(courseId), assignmentInput(body));
  }
  @Patch(':id')
  @RequirePermission('assignment:manage')
  update(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('id') id: string,
    @Body() body: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.assignments.update(
      r.sessionToken,
      parseCourseId(courseId),
      parseCourseId(id),
      assignmentUpdate(body),
    );
  }
}
