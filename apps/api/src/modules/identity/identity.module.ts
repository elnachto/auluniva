import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityController } from './identity.controller.js';
import { IdentityService } from './identity.service.js';
import { AccessGuard } from './access.guard.js';
import { PasswordService } from './password.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [IdentityController],
  providers: [IdentityService, PasswordService, { provide: APP_GUARD, useClass: AccessGuard }],
  exports: [IdentityService],
})
export class IdentityModule {}
