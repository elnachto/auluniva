import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { TeachingService } from './teaching.service.js';
import { TeachingController } from './teaching.controller.js';
@Module({
  imports: [DatabaseModule, IdentityModule],
  providers: [TeachingService],
  controllers: [TeachingController],
})
export class TeachingModule {}
