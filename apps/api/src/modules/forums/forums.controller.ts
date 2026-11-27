import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { ForumsService } from './forums.service.js';

@ApiTags('forums')
@Controller('courses/:courseId/forums')
export class ForumsController {
  constructor(private readonly forums: ForumsService) {}

  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('course:read')
  listForums(@Req() req: AuthorizedRequest, @Param('courseId') courseId: string) {
    return this.forums.listForums(req.sessionToken, courseId);
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: { title: 'Consultas', description: 'Preguntas del curso', kind: 'discussion' },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('course:read')
  createForum(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Body() body: unknown,
  ) {
    return this.forums.createForum(req.sessionToken, courseId, body);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get(':forumId/topics')
  @RequirePermission('course:read')
  listTopics(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('forumId') forumId: string,
  ) {
    return this.forums.listTopics(req.sessionToken, courseId, forumId);
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: { title: 'Consulta de prueba', body: '¿Cómo abordar el caso vacío?' },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post(':forumId/topics')
  @RequirePermission('course:read')
  createTopic(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('forumId') forumId: string,
    @Body() body: unknown,
  ) {
    return this.forums.createTopic(req.sessionToken, courseId, forumId, body);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get(':forumId/topics/:topicId')
  @RequirePermission('course:read')
  getTopic(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('forumId') forumId: string,
    @Param('topicId') topicId: string,
  ) {
    return this.forums.getTopic(req.sessionToken, courseId, forumId, topicId);
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: { body: 'Comienza definiendo el resultado esperado.', parentPostId: null },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post(':forumId/topics/:topicId/posts')
  @RequirePermission('course:read')
  createPost(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('forumId') forumId: string,
    @Param('topicId') topicId: string,
    @Body() body: unknown,
  ) {
    return this.forums.createPost(req.sessionToken, courseId, forumId, topicId, body);
  }

  @ApiBody({ schema: { type: 'object', example: { pinned: true } } })
  @ApiCookieAuth('aulunivaSession')
  @Patch(':forumId/topics/:topicId')
  @RequirePermission('course:read')
  moderateTopic(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('forumId') forumId: string,
    @Param('topicId') topicId: string,
    @Body() body: unknown,
  ) {
    return this.forums.moderateTopic(req.sessionToken, courseId, forumId, topicId, body);
  }

  @ApiCookieAuth('aulunivaSession')
  @Patch(':forumId/topics/:topicId/posts/:postId')
  @RequirePermission('course:read')
  moderatePost(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('forumId') forumId: string,
    @Param('topicId') topicId: string,
    @Param('postId') postId: string,
    @Body() body: unknown,
  ) {
    return this.forums.moderatePost(req.sessionToken, courseId, forumId, topicId, postId, body);
  }
}
