import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { CourseStructureController } from './course-structure.controller.js';
import { CourseStructureService } from './course-structure.service.js';
@Module({
  imports: [CoursesModule],
  controllers: [CourseStructureController],
  providers: [CourseStructureService],
})
export class CourseStructureModule {}
