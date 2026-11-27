import { Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { NotificationsService } from './notifications.service.js';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @RequirePermission('course:read')
  listMine(@Req() req: AuthorizedRequest, @Query('limit') limit?: string) {
    const parsed = limit ? Number.parseInt(limit, 10) : undefined;
    return this.notifications.listMine(
      req.sessionToken,
      Number.isInteger(parsed) ? parsed : 30,
    );
  }

  @Post(':id/read')
  @RequirePermission('course:read')
  markRead(@Req() req: AuthorizedRequest, @Param('id') id: string) {
    return this.notifications.markRead(req.sessionToken, id);
  }

  @Post('read-all')
  @RequirePermission('course:read')
  markAllRead(@Req() req: AuthorizedRequest) {
    return this.notifications.markAllRead(req.sessionToken);
  }
}
