import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { AssignmentsService } from './assignments.service.js';
import { AssignmentsController } from './assignments.controller.js';
import { SubmissionsService } from './submissions.service.js';
import { SubmissionsController } from './submissions.controller.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { GRADE_SOURCE } from '../../contracts/grade-source.js';
import { AGENDA_SOURCE } from '../../contracts/agenda-source.js';
import { AssignmentGradesSource } from './assignment-grades.source.js';
import { AssignmentAgendaSource } from './assignment-agenda.source.js';
import { SubmissionRosterService } from './submission-roster.service.js';
@Module({
  imports: [CoursesModule, DatabaseModule, IdentityModule],
  controllers: [AssignmentsController, SubmissionsController],
  providers: [
    AssignmentsService,
    SubmissionsService,
    SubmissionRosterService,
    AssignmentGradesSource,
    AssignmentAgendaSource,
    { provide: GRADE_SOURCE, useExisting: AssignmentGradesSource },
    { provide: AGENDA_SOURCE, useExisting: AssignmentAgendaSource },
  ],
  exports: [GRADE_SOURCE, AGENDA_SOURCE],
})
export class AssignmentsModule {}
