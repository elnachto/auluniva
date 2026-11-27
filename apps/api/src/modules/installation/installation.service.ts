import { ConflictException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import type { InstitutionInput } from './institution.input.js';

interface InstitutionRow {
  id: string;
  name: string;
  code: string;
  created_at: Date;
}
export interface Institution {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}
const mapInstitution = (row: InstitutionRow): Institution => ({
  id: row.id,
  name: row.name,
  code: row.code,
  createdAt: row.created_at.toISOString(),
});

@Injectable()
export class InstallationService {
  constructor(private readonly database: DatabaseService) {}

  async readInstitution(): Promise<{ institution: Institution | null }> {
    try {
      const result = await this.database.query<InstitutionRow>(`
        SELECT i.id, i.name, i.code, i.created_at
        FROM auluniva.installation_settings s
        JOIN auluniva.institutions i ON i.id = s.institution_id
        WHERE s.singleton = true
      `);
      return { institution: result.rows[0] ? mapInstitution(result.rows[0]) : null };
    } catch {
      throw new ServiceUnavailableException(
        'No se pudo consultar la institución. Comprueba la base de datos y sus migraciones.',
      );
    }
  }

  async initialize(input: InstitutionInput): Promise<{ institution: Institution }> {
    try {
      return await this.database.transaction(async (client) => {
        // Serializa este único proceso de instalación, no limita la tabla de instituciones.
        await client.query('SELECT pg_advisory_xact_lock(1791417600)');
        const existing = await client.query(
          'SELECT institution_id FROM auluniva.installation_settings WHERE singleton = true',
        );
        if (existing.rowCount)
          throw new ConflictException('Esta instalación ya tiene una institución configurada.');
        const inserted = await client.query<InstitutionRow>(
          `
          INSERT INTO auluniva.institutions (name, code) VALUES ($1, $2)
          RETURNING id, name, code, created_at
        `,
          [input.name, input.code],
        );
        const institution = mapInstitution(inserted.rows[0]);
        await client.query(
          'INSERT INTO auluniva.installation_settings (institution_id) VALUES ($1)',
          [institution.id],
        );
        return { institution };
      });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if ((error as { code?: string })?.code === '23505') {
        throw new ConflictException('La institución ya está registrada.');
      }
      throw new ServiceUnavailableException(
        'No se pudo guardar la institución. Puedes volver a intentarlo.',
      );
    }
  }
}
