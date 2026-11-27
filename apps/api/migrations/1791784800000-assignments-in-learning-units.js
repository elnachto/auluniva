export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.course_assignments ADD COLUMN unit_id uuid;
    ALTER TABLE auluniva.course_assignments ADD CONSTRAINT assignment_unit_scope
      FOREIGN KEY(institution_id,course_id,unit_id)
      REFERENCES auluniva.course_units(institution_id,course_id,id) ON DELETE RESTRICT;
    CREATE INDEX course_assignments_unit_page ON auluniva.course_assignments
      (institution_id,course_id,unit_id,created_at DESC,id DESC);
    GRANT UPDATE(unit_id) ON auluniva.course_assignments TO auluniva_app;
  `);
}
export function down() {
  throw new Error('Los vínculos requieren una reversión planificada sin perder organización.');
}
