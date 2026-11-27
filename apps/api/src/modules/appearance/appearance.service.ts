import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  initialAppearance,
  validAppearance,
  validSettings,
  type Appearance,
  type AppearanceSettings,
} from '@auluniva/appearance';
import {
  studioSettingsOf,
  validStudioSettings,
  validAccessPage,
  type StudioSettings,
  type AccessPage,
} from '@auluniva/appearance/studio-document';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';
import { permits } from '../identity/access.policy.js';
import type { AppearanceInput } from './appearance.input.js';
interface AppearanceRow {
  brand_color: string;
  heading_font: Appearance['headingFont'];
  corners: Appearance['corners'];
  canvas: Appearance['canvas'];
  spacing: Appearance['spacing'];
  access_page: AccessPage | null;
  schema_version: number;
  version: number;
  updated_at: Date;
}
const columns =
  'brand_color, heading_font, corners, canvas, spacing, access_page, schema_version, version, updated_at';
interface DraftRow {
  settings: (AppearanceSettings & { accessPage?: AccessPage }) | null;
  base_version: number;
  version: number;
  updated_at: Date;
}
function draftOf(row?: DraftRow) {
  if (
    row?.settings &&
    (!validSettings(row.settings) ||
      (row.settings.accessPage !== undefined &&
        !validAccessPage(row.settings.accessPage, row.settings.canvas)))
  )
    throw new ServiceUnavailableException();
  return {
    settings: row?.settings ? studioSettingsOf(row.settings) : null,
    baseVersion: row?.base_version ?? 0,
    version: row?.version ?? 0,
    updatedAt: row?.updated_at.toISOString() ?? null,
  };
}
function project(row?: AppearanceRow): Appearance {
  if (!row || row.version == null) return { ...initialAppearance };
  const value = {
    brandColor: row.brand_color,
    headingFont: row.heading_font,
    corners: row.corners,
    canvas: row.canvas,
    spacing: row.spacing,
    schemaVersion: row.schema_version,
    version: row.version,
    updatedAt: row.updated_at.toISOString(),
    ...(row.access_page ? { accessPage: row.access_page } : {}),
  };
  if (!validAppearance(value)) throw new ServiceUnavailableException();
  return value;
}
@Injectable()
export class AppearanceService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  private async execute<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la apariencia.',
      });
    }
  }
  readPublic() {
    return this.execute(async () => {
      const result = await this.database.query<AppearanceRow>(
        `SELECT a.* FROM auluniva.installation_settings s LEFT JOIN auluniva.institution_appearance a ON a.institution_id = s.institution_id WHERE s.singleton = true`,
      );
      return { appearance: project(result.rows[0]) };
    });
  }
  read(institutionId: string) {
    return this.execute(async () => {
      const result = await this.database.query<AppearanceRow>(
        `SELECT ${columns} FROM auluniva.institution_appearance WHERE institution_id = $1`,
        [institutionId],
      );
      return { appearance: project(result.rows[0]) };
    });
  }
  update(token: string, input: AppearanceInput) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.identity.readSession(token, client);
        if (!permits(session.role, 'appearance:update')) throw new ForbiddenException();
        // Serializa también el primer guardado; la clave procede exclusivamente de la sesión.
        await client.query('SELECT pg_advisory_xact_lock(1791662400, hashtext($1))', [
          session.institution.id,
        ]);
        const current = await this.identity.readSession(token, client);
        if (Date.parse(current.expiresAt) <= Date.now()) throw new UnauthorizedException();
        if (!permits(current.role, 'appearance:update')) throw new ForbiddenException();
        return this.publish(client, session.institution.id, session.user.id, input);
      }),
    );
  }
  private async publish(
    client: PoolClient,
    institutionId: string,
    userId: string,
    input: AppearanceInput & { accessPage?: AccessPage },
  ) {
    const previous = await client.query<AppearanceRow>(
      `SELECT ${columns} FROM auluniva.institution_appearance WHERE institution_id = $1 FOR UPDATE`,
      [institutionId],
    );
    const before = project(previous.rows[0]);
    if (before.version !== input.version)
      throw new ConflictException({
        errorCode: 'VERSION_CONFLICT',
        message: 'La apariencia cambió en otra sesión.',
      });
    const page = input.accessPage ?? before.accessPage;
    if (page && !validAccessPage(page, input.canvas ?? before.canvas))
      throw new BadRequestException({ errorCode: 'INVALID_ACCESS_PAGE' });
    const result = await client.query<AppearanceRow>(
      `
        INSERT INTO auluniva.institution_appearance (institution_id, brand_color, heading_font, corners, canvas, spacing, access_page, version)
        VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 1)
        ON CONFLICT (institution_id) DO UPDATE SET brand_color = EXCLUDED.brand_color, heading_font = EXCLUDED.heading_font,
          corners = EXCLUDED.corners, canvas = EXCLUDED.canvas, spacing = EXCLUDED.spacing, access_page = EXCLUDED.access_page, version = institution_appearance.version + 1, updated_at = now()
        RETURNING ${columns}`,
      [
        institutionId,
        input.brandColor,
        input.headingFont,
        input.corners,
        input.canvas ?? before.canvas,
        input.spacing ?? before.spacing,
        page ? JSON.stringify(page) : null,
      ],
    );
    const appearance = project(result.rows[0]);
    await client.query(
      'INSERT INTO auluniva.appearance_events (institution_id, actor_user_id, changes) VALUES ($1, $2, $3::jsonb)',
      [institutionId, userId, JSON.stringify({ before, after: appearance })],
    );
    await client.query(
      'INSERT INTO auluniva.appearance_revisions (institution_id, version, appearance) VALUES ($1, $2, $3::jsonb)',
      [institutionId, appearance.version, JSON.stringify(appearance)],
    );
    return { appearance };
  }
  private studioTransaction<T>(
    token: string,
    permission: 'appearance:read' | 'appearance:update',
    work: (
      client: PoolClient,
      session: Awaited<ReturnType<IdentityService['readSession']>>,
      published: Appearance,
      draft: ReturnType<typeof draftOf>,
    ) => Promise<T>,
  ) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const initial = await this.identity.readSession(token, client);
        await client.query('SELECT pg_advisory_xact_lock(1791662400, hashtext($1))', [
          initial.institution.id,
        ]);
        const session = await this.identity.readSession(token, client);
        if (Date.parse(session.expiresAt) <= Date.now()) throw new UnauthorizedException();
        if (!permits(session.role, permission)) throw new ForbiddenException();
        const appearance = await client.query<AppearanceRow>(
          `SELECT ${columns} FROM auluniva.institution_appearance WHERE institution_id = $1`,
          [session.institution.id],
        );
        const draft = await client.query<DraftRow>(
          'SELECT settings, base_version, version, updated_at FROM auluniva.appearance_drafts WHERE institution_id = $1',
          [session.institution.id],
        );
        return work(client, session, project(appearance.rows[0]), draftOf(draft.rows[0]));
      }),
    );
  }
  readStudio(token: string) {
    return this.studioTransaction(
      token,
      'appearance:read',
      async (_client, _session, appearance, draft) => ({ appearance, draft }),
    );
  }
  revisions(token: string, before?: number) {
    return this.studioTransaction(token, 'appearance:read', async (client, session) => {
      const result = await client.query<{ appearance: Appearance }>(
        'SELECT appearance FROM auluniva.appearance_revisions WHERE institution_id = $1 AND ($2::integer IS NULL OR version < $2) ORDER BY version DESC LIMIT 21',
        [session.institution.id, before ?? null],
      );
      const revisions = result.rows.slice(0, 20).map((row) => {
        if (!validAppearance(row.appearance)) throw new ServiceUnavailableException();
        return row.appearance;
      });
      return { revisions, nextBefore: result.rows.length > 20 ? revisions.at(-1)!.version : null };
    });
  }
  saveDraft(
    token: string,
    input: AppearanceInput & { draftVersion: number; accessPage?: AccessPage },
  ) {
    return this.studioTransaction(
      token,
      'appearance:update',
      async (client, session, appearance, draft) => {
        this.checkVersions(appearance, draft, input);
        const settings = studioSettingsOf({
          ...appearance,
          ...input,
          accessPage: input.accessPage ?? draft.settings?.accessPage ?? appearance.accessPage,
        });
        if (!validStudioSettings(settings))
          throw new BadRequestException({ errorCode: 'INVALID_ACCESS_PAGE' });
        const next = await this.writeDraft(
          client,
          session.institution.id,
          settings,
          appearance.version,
        );
        await this.draftEvent(client, session, 'saved', next);
        return { appearance, draft: next };
      },
    );
  }
  discardDraft(token: string, input: { version: number; draftVersion: number }) {
    return this.studioTransaction(
      token,
      'appearance:update',
      async (client, session, appearance, draft) => {
        this.checkVersions(appearance, draft, input);
        const next = await this.writeDraft(
          client,
          session.institution.id,
          null,
          appearance.version,
        );
        await this.draftEvent(client, session, 'discarded', next);
        return { appearance, draft: next };
      },
    );
  }
  publishDraft(token: string, input: { version: number; draftVersion: number }) {
    return this.studioTransaction(
      token,
      'appearance:update',
      async (client, session, appearance, draft) => {
        this.checkVersions(appearance, draft, input);
        if (!draft.settings || draft.baseVersion !== appearance.version)
          throw new ConflictException({ errorCode: 'VERSION_CONFLICT' });
        const published = await this.publish(client, session.institution.id, session.user.id, {
          ...draft.settings,
          version: appearance.version,
        });
        const next = await this.writeDraft(
          client,
          session.institution.id,
          null,
          published.appearance.version,
        );
        await this.draftEvent(client, session, 'published', next);
        return { ...published, draft: next };
      },
    );
  }
  private checkVersions(
    appearance: Appearance,
    draft: ReturnType<typeof draftOf>,
    input: { version: number; draftVersion: number },
  ) {
    if (
      appearance.version !== input.version ||
      draft.version !== input.draftVersion ||
      draft.version >= 2147483646
    )
      throw new ConflictException({ errorCode: 'VERSION_CONFLICT' });
  }
  private async writeDraft(
    client: PoolClient,
    institutionId: string,
    settings: StudioSettings | null,
    baseVersion: number,
  ) {
    const result = await client.query<DraftRow>(
      `INSERT INTO auluniva.appearance_drafts (institution_id, settings, base_version, version) VALUES ($1, $2::jsonb, $3, 1)
      ON CONFLICT (institution_id) DO UPDATE SET settings = EXCLUDED.settings, base_version = EXCLUDED.base_version, version = appearance_drafts.version + 1, updated_at = now()
      RETURNING settings, base_version, version, updated_at`,
      [institutionId, settings ? JSON.stringify(settings) : null, baseVersion],
    );
    return draftOf(result.rows[0]);
  }
  private draftEvent(
    client: PoolClient,
    session: Awaited<ReturnType<IdentityService['readSession']>>,
    action: string,
    draft: ReturnType<typeof draftOf>,
  ) {
    return client.query(
      'INSERT INTO auluniva.appearance_draft_events (institution_id, actor_user_id, action, draft_version, base_version) VALUES ($1, $2, $3, $4, $5)',
      [session.institution.id, session.user.id, action, draft.version, draft.baseVersion],
    );
  }
}
