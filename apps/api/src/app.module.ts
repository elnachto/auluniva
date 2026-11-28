import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { createValidationPipe } from './config/validation.js';
import { ProblemDetailsFilter } from './config/problem-details.filter.js';
import { validateEnvironment } from './config/environment.js';
import { HealthModule } from './modules/health/health.module.js';
import { InstallationModule } from './modules/installation/installation.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { OrganizationModule } from './modules/organization/organization.module.js';
import { AppearanceModule } from './modules/appearance/appearance.module.js';
import { CoursesModule } from './modules/courses/courses.module.js';
import { ResponsibilitiesModule } from './modules/responsibilities/responsibilities.module.js';
import { TeachersModule } from './modules/teachers/teachers.module.js';
import { SubjectsModule } from './modules/subjects/subjects.module.js';
import { TeachingModule } from './modules/teaching/teaching.module.js';
import { AcademicsModule } from './modules/academics/academics.module.js';
import { AnnouncementsModule } from './modules/announcements/announcements.module.js';
import { CourseStructureModule } from './modules/course-structure/course-structure.module.js';
import { StudentsModule } from './modules/students/students.module.js';
import { AssignmentsModule } from './modules/assignments/assignments.module.js';
import { QuizzesModule } from './modules/quizzes/quizzes.module.js';
import { CalendarModule } from './modules/calendar/calendar.module.js';
import { FilesModule } from './modules/files/files.module.js';
import { GradebookModule } from './modules/gradebook/gradebook.module.js';
import { ForumsModule } from './modules/forums/forums.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnvironment,
    }),
    HealthModule,
    InstallationModule,
    IdentityModule,
    OrganizationModule,
    AppearanceModule,
    CoursesModule,
    ResponsibilitiesModule,
    TeachersModule,
    SubjectsModule,
    AcademicsModule,
    TeachingModule,
    AnnouncementsModule,
    AssignmentsModule,
    StudentsModule,
    CourseStructureModule,
    QuizzesModule,
    CalendarModule,
    FilesModule,
    GradebookModule,
    ForumsModule,
    NotificationsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
    { provide: APP_PIPE, useFactory: createValidationPipe },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply((_request: IncomingMessage, response: ServerResponse, next: () => void) => {
        response.removeHeader('X-Powered-By');
        response.setHeader('Cache-Control', 'no-store');
        response.setHeader('X-Content-Type-Options', 'nosniff');
        response.setHeader('X-Frame-Options', 'DENY');
        response.setHeader('Referrer-Policy', 'no-referrer');
        next();
      })
      .forRoutes('*');
  }
}
