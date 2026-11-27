import { ApiTags } from '@nestjs/swagger';
import { timingSafeEqual } from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Post,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InstallationService } from './installation.service.js';
import { parseInstitutionInput } from './institution.input.js';
import { PublicRoute } from '../identity/access.policy.js';

@ApiTags('installation')
@Controller('installation')
export class InstallationController {
  constructor(
    private readonly installation: InstallationService,
    private readonly config: ConfigService,
  ) {}

  @Get('institution')
  @PublicRoute()
  @Header('Cache-Control', 'no-store')
  readInstitution() {
    return this.installation.readInstitution();
  }

  @Post('institution')
  @PublicRoute()
  @Header('Cache-Control', 'no-store')
  initialize(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    const token = this.config.get<string>('SETUP_TOKEN');
    if (!token)
      throw new ServiceUnavailableException(
        'La configuración inicial está deshabilitada. Define la clave de instalación en el servidor.',
      );
    const expected = Buffer.from(`Bearer ${token}`);
    const actual = Buffer.from(authorization ?? '');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new UnauthorizedException('La clave de instalación no es válida.');
    }
    return this.installation.initialize(parseInstitutionInput(body));
  }
}
