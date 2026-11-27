export function up(pgm) {
  pgm.sql(`
 CREATE FUNCTION auluniva.valid_schedule_zone(zone text) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=zone) $$;
 ALTER TABLE auluniva.course_assignments ADD COLUMN time_zone text, ADD COLUMN due_at timestamptz, ADD COLUMN cutoff_at timestamptz;
 ALTER TABLE auluniva.course_assignments ADD CONSTRAINT assignment_schedule_complete CHECK
 ((time_zone IS NULL AND due_at IS NULL AND cutoff_at IS NULL) OR
 (time_zone IS NOT NULL AND char_length(time_zone)<=80 AND auluniva.valid_schedule_zone(time_zone) AND due_at IS NOT NULL AND cutoff_at IS NOT NULL AND due_at<=cutoff_at AND date_trunc('second',due_at)=due_at AND date_trunc('second',cutoff_at)=cutoff_at));
 GRANT UPDATE(time_zone,due_at,cutoff_at) ON auluniva.course_assignments TO auluniva_app;
 ALTER TABLE auluniva.assignment_submissions ADD COLUMN snapshot_time_zone text, ADD COLUMN snapshot_due_at timestamptz, ADD COLUMN snapshot_cutoff_at timestamptz, ADD COLUMN timing_status text;
 ALTER TABLE auluniva.assignment_submissions ADD CONSTRAINT submission_schedule_complete CHECK
 ((snapshot_time_zone IS NULL AND snapshot_due_at IS NULL AND snapshot_cutoff_at IS NULL) OR
 (snapshot_time_zone IS NOT NULL AND snapshot_due_at IS NOT NULL AND snapshot_cutoff_at IS NOT NULL AND snapshot_due_at<=snapshot_cutoff_at));
 ALTER TABLE auluniva.assignment_submissions ADD CONSTRAINT submission_timing_status CHECK
 (timing_status IS NULL OR (state='submitted' AND snapshot_due_at IS NOT NULL AND timing_status IN ('on_time','late')));
 GRANT UPDATE(snapshot_time_zone,snapshot_due_at,snapshot_cutoff_at,timing_status) ON auluniva.assignment_submissions TO auluniva_app;
`);
}
export function down() {
  throw new Error('Los plazos y recibos necesitan una reversión planificada sin borrar evidencia.');
}
