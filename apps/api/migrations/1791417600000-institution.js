export function up(pgm) {
  pgm.sql(`
    CREATE SCHEMA auluniva;
    REVOKE ALL ON SCHEMA auluniva FROM PUBLIC;
    CREATE TABLE auluniva.institutions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name varchar(160) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 3 AND 160),
      code varchar(50) NOT NULL UNIQUE CHECK (code ~ '^[a-z][a-z0-9-]{1,49}$'),
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE auluniva.installation_settings (
      singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
      institution_id uuid NOT NULL UNIQUE REFERENCES auluniva.institutions(id) ON DELETE RESTRICT
    );
    GRANT USAGE ON SCHEMA auluniva TO auluniva_app;
    GRANT SELECT, INSERT ON auluniva.institutions, auluniva.installation_settings TO auluniva_app;
  `);
}

export function down() {
  throw new Error(
    'La identidad institucional requiere una reversión planificada; no se elimina automáticamente.',
  );
}
