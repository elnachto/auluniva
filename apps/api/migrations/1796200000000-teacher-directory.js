export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.teachers ALTER COLUMN unit_id DROP NOT NULL;
    CREATE INDEX teachers_directory ON auluniva.teachers(institution_id,id) WHERE unit_id IS NULL;
  `);
}
export function down() {
  throw new Error(
    'Los docentes sin área requieren una reversión planificada que conserve sus cuentas.',
  );
}
