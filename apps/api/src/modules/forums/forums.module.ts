import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { ForumsController } from './forums.controller.js';
import { ForumsService } from './forums.service.js';

@Module({
  imports: [CoursesModule],
  controllers: [ForumsController],
  providers: [ForumsService],
  exports: [ForumsService],
})
export class ForumsModule {}
