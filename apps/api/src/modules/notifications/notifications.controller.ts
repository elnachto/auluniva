import { ApiTags, ApiCookieAuth } from '@nestjs/swagger';
import { Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { NotificationsService } from './notifications.service.js';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @ApiCookieAuth('aulunivaSession')
  @Get()
  @RequirePermission('course:read')
  listMine(@Req() req: AuthorizedRequest, @Query('limit') limit?: string) {
    const parsed = limit ? Number.parseInt(limit, 10) : undefined;
    return this.notifications.listMine(req.sessionToken, Number.isInteger(parsed) ? parsed : 30);
  }

  @ApiCookieAuth('aulunivaSession')
  @Post(':id/read')
  @RequirePermission('course:read')
  markRead(@Req() req: AuthorizedRequest, @Param('id') id: string) {
    return this.notifications.markRead(req.sessionToken, id);
  }

  @ApiCookieAuth('aulunivaSession')
  @Post('read-all')
  @RequirePermission('course:read')
  markAllRead(@Req() req: AuthorizedRequest) {
    return this.notifications.markAllRead(req.sessionToken);
  }
}
