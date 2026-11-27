export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.courses ADD COLUMN subject_id uuid, ADD COLUMN period_id uuid,
      ADD FOREIGN KEY(institution_id,subject_id) REFERENCES auluniva.subjects(institution_id,id) ON DELETE RESTRICT,
      ADD FOREIGN KEY(institution_id,period_id) REFERENCES auluniva.academic_periods(institution_id,id) ON DELETE RESTRICT;
    CREATE INDEX courses_by_period ON auluniva.courses(institution_id,period_id,id);
    CREATE INDEX courses_by_subject ON auluniva.courses(institution_id,subject_id,id);
    GRANT UPDATE(subject_id,period_id) ON auluniva.courses TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'La relación de cursos con asignaturas y periodos requiere una reversión planificada.',
  );
}
