export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.appearance_drafts (
      institution_id uuid PRIMARY KEY REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      settings jsonb CHECK (settings IS NULL OR jsonb_typeof(settings) = 'object'),
      base_version integer NOT NULL CHECK (base_version >= 0),
      version integer NOT NULL CHECK (version > 0),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE auluniva.appearance_revisions (
      institution_id uuid NOT NULL REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      version integer NOT NULL CHECK (version > 0),
      appearance jsonb NOT NULL CHECK (jsonb_typeof(appearance) = 'object'),
      PRIMARY KEY (institution_id, version)
    );
    INSERT INTO auluniva.appearance_revisions (institution_id, version, appearance)
      SELECT institution_id, version, jsonb_build_object('schemaVersion', schema_version,
        'brandColor', brand_color, 'headingFont', heading_font, 'corners', corners,
        'canvas', canvas, 'spacing', spacing, 'version', version, 'updatedAt', updated_at)
      FROM auluniva.institution_appearance;
    CREATE TABLE auluniva.appearance_draft_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      actor_user_id uuid NOT NULL,
      action varchar(20) NOT NULL CHECK (action IN ('saved', 'discarded', 'published')),
      draft_version integer NOT NULL,
      base_version integer NOT NULL,
      occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (institution_id, actor_user_id) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );
    GRANT SELECT, INSERT ON auluniva.appearance_drafts TO auluniva_app;
    GRANT UPDATE (settings, base_version, version, updated_at) ON auluniva.appearance_drafts TO auluniva_app;
    GRANT SELECT, INSERT ON auluniva.appearance_revisions TO auluniva_app;
    GRANT INSERT ON auluniva.appearance_draft_events TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'Studio requiere una reversión planificada; no se eliminan borradores ni revisiones.',
  );
}
