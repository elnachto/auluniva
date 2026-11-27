import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ForumsController } from './forums.controller.js';
import { ForumsService } from './forums.service.js';

@Module({
  imports: [CoursesModule, NotificationsModule],
  controllers: [ForumsController],
  providers: [ForumsService],
  exports: [ForumsService],
})
export class ForumsModule {}
