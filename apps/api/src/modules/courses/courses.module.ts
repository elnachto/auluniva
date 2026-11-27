import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { CoursesController } from './courses.controller.js';
import { CoursesService } from './courses.service.js';
import { CoursesSummaryService } from './courses-summary.service.js';
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [CoursesController],
  providers: [CoursesService, CoursesSummaryService],
  exports: [CoursesService],
})
export class CoursesModule {}
