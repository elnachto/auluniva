import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import type { ServerResponse } from 'node:http';
import { Body, Controller, Get, Param, Put, Req, Res } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { GradebookService } from './gradebook.service.js';

@ApiTags('gradebook')
@Controller('courses/:courseId/gradebook')
export class GradebookController {
  constructor(private readonly gradebook: GradebookService) {}

  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('course:read')
  getCourseGradebook(@Req() req: AuthorizedRequest, @Param('courseId') courseId: string) {
    return this.gradebook.getCourseGradebook(req.sessionToken, courseId);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('me')
  @RequirePermission('course:read')
  getStudentOwnGrades(@Req() req: AuthorizedRequest, @Param('courseId') courseId: string) {
    return this.gradebook.getStudentOwnGrades(req.sessionToken, courseId);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('csv')
  @RequirePermission('course:read')
  async exportCsv(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Res() res: ServerResponse,
  ) {
    const csv = await this.gradebook.exportCsv(req.sessionToken, courseId);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="calificaciones-${courseId.slice(0, 8)}.csv"`,
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(csv);
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: {
        categories: [
          { name: 'Tareas', source: 'assignment', weightPercent: 60 },
          { name: 'Cuestionarios', source: 'quiz', weightPercent: 40 },
        ],
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Put('categories')
  @RequirePermission('course:read')
  saveCategories(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Body() body: unknown,
  ) {
    return this.gradebook.saveCategories(req.sessionToken, courseId, body);
  }
}
