import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../infrastructure/database/database.service.js';

export interface ReadinessReport {
  api: 'available';
  database: 'available' | 'unavailable';
  checkedAt: string;
}

@Injectable()
export class HealthService {
  constructor(private readonly database: DatabaseService) {}

  async checkReadiness(): Promise<ReadinessReport> {
    const available = await this.database.isAvailable();
    return {
      api: 'available',
      database: available ? 'available' : 'unavailable',
      checkedAt: new Date().toISOString(),
    };
  }
}
