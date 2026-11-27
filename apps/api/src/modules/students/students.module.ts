import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { StudentsController } from './students.controller.js';
import { StudentsService } from './students.service.js';
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [StudentsController],
  providers: [StudentsService],
})
export class StudentsModule {}
