import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { AcademicsController } from './academics.controller.js';
import { AcademicsService } from './academics.service.js';
import { GroupMembersController } from './group-members.controller.js';
import { GroupMembersService } from './group-members.service.js';
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [AcademicsController, GroupMembersController],
  providers: [AcademicsService, GroupMembersService],
})
export class AcademicsModule {}
