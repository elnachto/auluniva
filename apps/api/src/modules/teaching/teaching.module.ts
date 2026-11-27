import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { TeachingService } from './teaching.service.js';
import { TeachingController } from './teaching.controller.js';
import { TeachingDirectoryController } from './teaching-directory.controller.js';
import { TeachingDirectoryService } from './teaching-directory.service.js';
@Module({
  imports: [DatabaseModule, IdentityModule],
  providers: [TeachingService, TeachingDirectoryService],
  controllers: [TeachingDirectoryController, TeachingController],
})
export class TeachingModule {}
