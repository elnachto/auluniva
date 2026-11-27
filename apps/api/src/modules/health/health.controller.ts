import { ApiTags } from '@nestjs/swagger';
import { Controller, Get, Header, ServiceUnavailableException } from '@nestjs/common';
import { HealthService, type ReadinessReport } from './health.service.js';
import { PublicRoute } from '../identity/access.policy.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get('live')
  @PublicRoute()
  @Header('Cache-Control', 'no-store')
  getLiveness(): { api: 'available' } {
    return { api: 'available' };
  }

  @Get('ready')
  @PublicRoute()
  @Header('Cache-Control', 'no-store')
  async getReadiness(): Promise<ReadinessReport> {
    const report = await this.health.checkReadiness();
    if (report.database === 'unavailable') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
