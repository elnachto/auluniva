import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { ResponsibilitiesController } from './responsibilities.controller.js';
import { ResponsibilitiesService } from './responsibilities.service.js';
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [ResponsibilitiesController],
  providers: [ResponsibilitiesService],
})
export class ResponsibilitiesModule {}
