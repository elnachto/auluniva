export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.institution_appearance ADD COLUMN access_page jsonb
      CHECK (access_page IS NULL OR jsonb_typeof(access_page) = 'object');
    GRANT UPDATE (access_page) ON auluniva.institution_appearance TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'La composición de acceso requiere reversión planificada; no se elimina contenido publicado.',
  );
}
