import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { parseCourseId, requireEmptyCourseQuery } from '../courses/course.input.js';
import {
  assignmentInput,
  assignmentUpdate,
  assignmentQuery,
  assignmentUnitQuery,
} from './assignment.input.js';
import { CreateAssignmentDto, UpdateAssignmentDto } from './assignment.dto.js';
import { plain } from '../../config/validation.js';
import { AssignmentsService } from './assignments.service.js';
@ApiTags('assignments')
@Controller('courses/:courseId/assignments')
export class AssignmentsController {
  constructor(private readonly assignments: AssignmentsService) {}
  @ApiCookieAuth('aulunivaSession')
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
  @ApiCookieAuth('aulunivaSession')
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
  @ApiBody({
    type: CreateAssignmentDto,
    examples: {
      practica: {
        value: {
          title: 'Práctica de prueba',
          instructions: '<p>Explica tu solución y añade pruebas.</p>',
          format: 'html',
          dueDate: null,
          state: 'published',
          unitId: null,
          acceptingResponses: true,
          schedule: null,
        },
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('assignment:manage')
  create(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Body() body: CreateAssignmentDto,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.assignments.create(
      r.sessionToken,
      parseCourseId(courseId),
      assignmentInput(plain(body)),
    );
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch(':id')
  @RequirePermission('assignment:manage')
  update(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('id') id: string,
    @Body() body: UpdateAssignmentDto,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.assignments.update(
      r.sessionToken,
      parseCourseId(courseId),
      parseCourseId(id),
      assignmentUpdate(plain(body)),
    );
  }
}
