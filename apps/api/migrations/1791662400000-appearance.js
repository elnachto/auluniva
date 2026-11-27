export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.institution_appearance (
      institution_id uuid PRIMARY KEY REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version = 1),
      brand_color varchar(7) NOT NULL CHECK (brand_color ~ '^#[0-9a-f]{6}$'),
      heading_font varchar(20) NOT NULL CHECK (heading_font IN ('expressive', 'humanist')),
      corners varchar(20) NOT NULL CHECK (corners IN ('rounded', 'soft')),
      version integer NOT NULL CHECK (version > 0),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE auluniva.appearance_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL REFERENCES auluniva.institution_appearance(institution_id) ON DELETE RESTRICT,
      actor_user_id uuid NOT NULL,
      action varchar(40) NOT NULL DEFAULT 'appearance.updated' CHECK (action = 'appearance.updated'),
      changes jsonb NOT NULL CHECK (jsonb_typeof(changes) = 'object'),
      occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (institution_id, actor_user_id) REFERENCES auluniva.institution_memberships (institution_id, user_id) ON DELETE RESTRICT
    );
    CREATE INDEX appearance_events_institution ON auluniva.appearance_events (institution_id, occurred_at);
    GRANT SELECT, INSERT ON auluniva.institution_appearance TO auluniva_app;
    GRANT UPDATE (brand_color, heading_font, corners, version, updated_at) ON auluniva.institution_appearance TO auluniva_app;
    GRANT INSERT ON auluniva.appearance_events TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'La apariencia requiere una reversión planificada; no se eliminan datos automáticamente.',
  );
}
