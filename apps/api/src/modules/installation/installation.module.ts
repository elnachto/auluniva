import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { InstallationController } from './installation.controller.js';
import { InstallationService } from './installation.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [InstallationController],
  providers: [InstallationService],
})
export class InstallationModule {}
