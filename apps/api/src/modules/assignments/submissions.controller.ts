import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { parseCourseId, requireEmptyCourseQuery } from '../courses/course.input.js';
import { assignmentUnitQuery } from './assignment.input.js';
import { draftInput, sendInput, feedbackInput, gradeInput } from './submission.input.js';
import { SubmissionsService } from './submissions.service.js';
import { SubmissionRosterService } from './submission-roster.service.js';
import { rosterQuery } from './submission-roster.input.js';
@Controller('courses/:courseId/assignments/:id')
export class SubmissionsController {
  constructor(
    private readonly submissions: SubmissionsService,
    private readonly roster: SubmissionRosterService,
  ) {}

  @Get('review-roster')
  @RequirePermission('submission:review')
  reviewRoster(
    @Req() request: AuthorizedRequest,
    @Param('courseId') course: string,
    @Param('id') assignment: string,
    @Query() query: Record<string, unknown>,
  ) {
    return this.roster.list(
      request.sessionToken,
      parseCourseId(course),
      parseCourseId(assignment),
      rosterQuery(query),
    );
  }

  @Get('received-responses/:submissionId')
  @RequirePermission('submission:review')
  reviewOne(
    @Req() request: AuthorizedRequest,
    @Param('courseId') course: string,
    @Param('id') assignment: string,
    @Param('submissionId') submission: string,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(query);
    return this.submissions.readReceived(
      request.sessionToken,
      parseCourseId(course),
      parseCourseId(assignment),
      parseCourseId(submission),
    );
  }
  @Get('my-response')
  @RequirePermission('submission:write')
  mine(
    @Req() r: AuthorizedRequest,
    @Param('courseId') course: string,
    @Param('id') id: string,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.submissions.mine(r.sessionToken, parseCourseId(course), parseCourseId(id));
  }
  @Post('my-response/draft')
  @RequirePermission('submission:write')
  save(
    @Req() r: AuthorizedRequest,
    @Param('courseId') course: string,
    @Param('id') id: string,
    @Body() body: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.submissions.save(
      r.sessionToken,
      parseCourseId(course),
      parseCourseId(id),
      draftInput(body),
    );
  }
  @Post('my-response/send')
  @RequirePermission('submission:write')
  send(
    @Req() r: AuthorizedRequest,
    @Param('courseId') course: string,
    @Param('id') id: string,
    @Body() body: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.submissions.send(
      r.sessionToken,
      parseCourseId(course),
      parseCourseId(id),
      sendInput(body),
    );
  }
  @Post('received-responses/:submissionId/feedback')
  @RequirePermission('submission:feedback')
  feedback(
    @Req() r: AuthorizedRequest,
    @Param('courseId') course: string,
    @Param('id') id: string,
    @Param('submissionId') submission: string,
    @Body() body: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.submissions.publishFeedback(
      r.sessionToken,
      parseCourseId(course),
      parseCourseId(id),
      parseCourseId(submission),
      feedbackInput(body),
    );
  }
  @Post('received-responses/:submissionId/grade')
  @RequirePermission('submission:grade')
  grade(
    @Req() request: AuthorizedRequest,
    @Param('courseId') course: string,
    @Param('id') assignment: string,
    @Param('submissionId') submission: string,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(query);
    return this.submissions.publishGrade(
      request.sessionToken,
      parseCourseId(course),
      parseCourseId(assignment),
      parseCourseId(submission),
      gradeInput(body),
    );
  }
  @Get('received-responses')
  @RequirePermission('submission:review')
  received(
    @Req() r: AuthorizedRequest,
    @Param('courseId') course: string,
    @Param('id') id: string,
    @Query() q: Record<string, unknown>,
  ) {
    return this.submissions.received(
      r.sessionToken,
      parseCourseId(course),
      parseCourseId(id),
      assignmentUnitQuery(q).after,
    );
  }
}
