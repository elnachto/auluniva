export function up(pgm) {
  pgm.sql(`
 ALTER TABLE auluniva.course_assignments ADD COLUMN accepting_responses boolean NOT NULL DEFAULT true;
 GRANT UPDATE(accepting_responses) ON auluniva.course_assignments TO auluniva_app;
`);
}
export function down() {
  throw new Error(
    'Retirar el estado de recepción requiere una migración planificada que conserve las decisiones de cierre.',
  );
}
