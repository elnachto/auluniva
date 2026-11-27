import {Module} from '@nestjs/common';
import {CoursesModule} from '../courses/courses.module.js';
import {AssignmentsService} from './assignments.service.js';
import {AssignmentsController} from './assignments.controller.js';
import {SubmissionsService} from './submissions.service.js';
import {SubmissionsController} from './submissions.controller.js';
@Module({imports:[CoursesModule],controllers:[AssignmentsController,SubmissionsController],providers:[AssignmentsService,SubmissionsService]})
export class AssignmentsModule {}
