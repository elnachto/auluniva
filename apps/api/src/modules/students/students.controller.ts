import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IncomingMessage } from 'node:http';
import {
  PublicRoute,
  RequirePermission,
  type AuthorizedRequest,
} from '../identity/access.policy.js';
import { requireBrowserOrigin } from '../identity/identity.security.js';
import { parseCourseId, requireEmptyCourseQuery } from '../courses/course.input.js';
import { requireEmptyBody } from '../identity/password.input.js';
import { parseActivation, parseVersion } from '../responsibilities/responsibilities.input.js';
import {
  studentInvite,
  studentQuery,
  accountUpdate,
  enrollmentInput,
  enrollmentQuery,
  batchEnrollmentInput,
} from './students.input.js';
import { StudentsService } from './students.service.js';
import { StudentsBatchService } from './students-batch.service.js';
import { parseRoster } from './roster.js';
import { ImportStudentsDto } from './roster.dto.js';
import { plain } from '../../config/validation.js';
@ApiTags('students')
@Controller('students')
export class StudentsController {
  constructor(
    private readonly service: StudentsService,
    private readonly config: ConfigService,
    private readonly batch: StudentsBatchService,
  ) {}
  @ApiBody({
    type: ImportStudentsDto,
    examples: {
      revision: {
        value: {
          rows: [{ name: 'Estudiante de Prueba', email: 'nuevo.estudiante@example.test' }],
          dryRun: true,
        },
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('accounts/batch')
  @HttpCode(200)
  @RequirePermission('student:manage')
  inviteMany(
    @Req() r: AuthorizedRequest,
    @Body() b: ImportStudentsDto,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.batch.invite(r.sessionToken, parseRoster(plain(b)));
  }
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        courseId: '{{courseId}}',
        accountIds: ['{{accountId}}'],
        emails: [],
        dryRun: true,
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('enrollments/batch')
  @HttpCode(200)
  @RequirePermission('student:manage')
  enrollMany(@Req() r: AuthorizedRequest, @Body() b: unknown, @Query() q: Record<string, unknown>) {
    requireEmptyCourseQuery(q);
    return this.batch.enroll(r.sessionToken, batchEnrollmentInput(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('accounts')
  @RequirePermission('student:read')
  list(@Req() r: AuthorizedRequest, @Query() q: Record<string, unknown>) {
    return this.service.listAccounts(r.sessionToken, studentQuery(q));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('accounts')
  @RequirePermission('student:manage')
  invite(@Req() r: AuthorizedRequest, @Body() b: unknown, @Query() q: Record<string, unknown>) {
    requireEmptyCourseQuery(q);
    return this.service.invite(r.sessionToken, studentInvite(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch('accounts/:id')
  @RequirePermission('student:manage')
  update(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.updateAccount(r.sessionToken, parseCourseId(id), accountUpdate(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('accounts/:id/invitation')
  @HttpCode(200)
  @RequirePermission('student:manage')
  reissue(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.reissue(r.sessionToken, parseCourseId(id), parseVersion(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('accounts/:id/password-reset')
  @HttpCode(200)
  @RequirePermission('student:manage')
  resetAccess(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    requireEmptyBody(b);
    return this.service.resetAccess(r.sessionToken, parseCourseId(id));
  }
  @ApiCookieAuth('aulunivaSession')
  @Get('enrollments')
  @RequirePermission('student:read')
  listEnrollments(@Req() r: AuthorizedRequest, @Query() q: Record<string, unknown>) {
    const v = enrollmentQuery(q);
    return this.service.listEnrollments(r.sessionToken, v.courseId, v.after);
  }
  @ApiCookieAuth('aulunivaSession')
  @Post('enrollments')
  @RequirePermission('student:manage')
  enroll(@Req() r: AuthorizedRequest, @Body() b: unknown, @Query() q: Record<string, unknown>) {
    requireEmptyCourseQuery(q);
    return this.service.enroll(r.sessionToken, enrollmentInput(b));
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch('enrollments/:id')
  @RequirePermission('student:manage')
  change(
    @Req() r: AuthorizedRequest,
    @Param('id') id: string,
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.service.updateEnrollment(r.sessionToken, parseCourseId(id), accountUpdate(b));
  }
  @Post('activate') @HttpCode(200) @PublicRoute() activate(
    @Req() r: IncomingMessage & { ip?: string },
    @Body() b: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    requireBrowserOrigin(this.config, r);
    const v = parseActivation(b);
    return this.service.activate(v.token, v.password, r.ip ?? r.socket.remoteAddress ?? 'unknown');
  }
}
