import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { AppearanceController } from './appearance.controller.js';
import { AppearanceService } from './appearance.service.js';
@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [AppearanceController],
  providers: [AppearanceService],
})
export class AppearanceModule {}
