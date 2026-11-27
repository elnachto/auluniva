import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { AnnouncementsService } from './announcements.service.js';
import { AnnouncementsController } from './announcements.controller.js';
@Module({
  imports: [CoursesModule],
  controllers: [AnnouncementsController],
  providers: [AnnouncementsService],
})
export class AnnouncementsModule {}
