import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { parseCourseId, requireEmptyCourseQuery } from '../courses/course.input.js';
import { announcementInput, announcementUpdate, announcementQuery } from './announcement.input.js';
import { AnnouncementsService } from './announcements.service.js';
@ApiTags('announcements')
@Controller('courses/:courseId/announcements')
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}
  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('course:read')
  list(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Query() q: Record<string, unknown>,
  ) {
    const query = announcementQuery(q);
    return this.announcements.list(
      r.sessionToken,
      parseCourseId(courseId),
      query.after,
      query.publishedOnly,
    );
  }
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        title: 'Aviso de prueba',
        body: '<p>Próxima sesión de trabajo.</p>',
        format: 'html',
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('announcement:manage')
  create(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Body() body: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.announcements.create(
      r.sessionToken,
      parseCourseId(courseId),
      announcementInput(body),
    );
  }
  @ApiCookieAuth('aulunivaSession')
  @Patch(':id')
  @RequirePermission('announcement:manage')
  update(
    @Req() r: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('id') id: string,
    @Body() body: unknown,
    @Query() q: Record<string, unknown>,
  ) {
    requireEmptyCourseQuery(q);
    return this.announcements.update(
      r.sessionToken,
      parseCourseId(courseId),
      parseCourseId(id),
      announcementUpdate(body),
    );
  }
}
