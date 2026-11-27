import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { TeachersController } from './teachers.controller.js';
import { TeachersService } from './teachers.service.js';
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [TeachersController],
  providers: [TeachersService],
})
export class TeachersModule {}
