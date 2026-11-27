import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { Controller, Get, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { CalendarService } from './calendar.service.js';

@ApiTags('calendar')
@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  @ApiCookieAuth('aulunivaSession')
  @Get('events')
  @RequirePermission('course:read')
  listEvents(
    @Req() req: AuthorizedRequest,
    @Query('courseId') courseId?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = limit ? Number.parseInt(limit, 10) : undefined;
    return this.calendar.listEvents(req.sessionToken, {
      courseId,
      limit: Number.isInteger(parsedLimit) ? parsedLimit : undefined,
    });
  }
}
