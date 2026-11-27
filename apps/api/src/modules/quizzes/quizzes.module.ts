import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { CoursesModule } from '../courses/courses.module.js';
import { QuizAgendaSource } from './quiz-agenda.source.js';
import { QuizGradesSource } from './quiz-grades.source.js';
import { QuizzesController } from './quizzes.controller.js';
import { QuizzesService } from './quizzes.service.js';

@Module({
  imports: [CoursesModule, DatabaseModule, IdentityModule],
  controllers: [QuizzesController],
  providers: [QuizzesService, QuizGradesSource, QuizAgendaSource],
  exports: [QuizzesService, QuizGradesSource, QuizAgendaSource],
})
export class QuizzesModule {}
