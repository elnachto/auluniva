export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.institution_appearance
      ADD COLUMN canvas varchar(20) NOT NULL DEFAULT 'mist' CHECK (canvas IN ('white', 'warm', 'mist')),
      ADD COLUMN spacing varchar(20) NOT NULL DEFAULT 'comfortable' CHECK (spacing IN ('comfortable', 'compact'));
    ALTER TABLE auluniva.institution_appearance DROP CONSTRAINT institution_appearance_schema_version_check;
    ALTER TABLE auluniva.institution_appearance ALTER COLUMN schema_version SET DEFAULT 2;
    UPDATE auluniva.institution_appearance SET schema_version = 2;
    ALTER TABLE auluniva.institution_appearance ADD CONSTRAINT institution_appearance_schema_version_check CHECK (schema_version = 2);
    GRANT UPDATE (canvas, spacing) ON auluniva.institution_appearance TO auluniva_app;
  `);
}
export function down() {
  throw new Error('Requiere reversión planificada; no se descartan ajustes institucionales.');
}
