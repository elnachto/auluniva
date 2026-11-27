export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.organizational_units (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      name varchar(160) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
      code varchar(40) NOT NULL CHECK (code ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
      kind varchar(60) NOT NULL CHECK (char_length(btrim(kind)) BETWEEN 2 AND 60),
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (institution_id, code),
      UNIQUE (institution_id, id)
    );
    CREATE INDEX organizational_units_page ON auluniva.organizational_units (institution_id, id);
    CREATE TABLE auluniva.organization_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      actor_user_id uuid NOT NULL,
      unit_id uuid NOT NULL,
      action varchar(40) NOT NULL CHECK (action = 'unit.created'),
      occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (institution_id, actor_user_id) REFERENCES auluniva.institution_memberships (institution_id, user_id) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, unit_id) REFERENCES auluniva.organizational_units (institution_id, id) ON DELETE RESTRICT
    );
    CREATE INDEX organization_events_institution ON auluniva.organization_events (institution_id, occurred_at);
    GRANT SELECT, INSERT ON auluniva.organizational_units TO auluniva_app;
    GRANT INSERT ON auluniva.organization_events TO auluniva_app;
  `);
}

export function down() {
  throw new Error(
    'La organización requiere una reversión planificada; no se eliminan datos automáticamente.',
  );
}
