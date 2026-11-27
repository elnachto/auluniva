export function up(pgm) {
  pgm.sql(`
 ALTER TABLE auluniva.teaching_grants DROP CONSTRAINT teaching_grants_capabilities_check;
 ALTER TABLE auluniva.teaching_grants ADD CONSTRAINT teaching_grants_capabilities_check
 CHECK(capabilities <@ ARRAY['course:read','course:update','announcement:manage','assignment:manage','course:structure','submission:review']::text[]
 AND 'course:read'=ANY(capabilities) AND cardinality(capabilities) BETWEEN 1 AND 6);
 CREATE TABLE auluniva.assignment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, course_id uuid NOT NULL,
  assignment_id uuid NOT NULL, account_id uuid NOT NULL, user_id uuid NOT NULL,
  body text NOT NULL CHECK(char_length(body)<=8000), state text NOT NULL CHECK(state IN ('draft','submitted')),
  assignment_version integer NOT NULL CHECK(assignment_version>0),
  snapshot_title text NOT NULL CHECK(char_length(snapshot_title) BETWEEN 2 AND 160),
  snapshot_instructions text NOT NULL CHECK(char_length(snapshot_instructions) BETWEEN 1 AND 8000),
  snapshot_due_date date, policy text NOT NULL DEFAULT 'open' CHECK(policy='open'),
  version integer NOT NULL DEFAULT 1 CHECK(version>0), submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(), updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK((state='submitted')=(submitted_at IS NOT NULL)),
  CHECK(state='draft' OR length(btrim(body,E' \\t\\r\\n'))>0),
  UNIQUE(institution_id,course_id,assignment_id,account_id), UNIQUE(institution_id,course_id,assignment_id,id),
  FOREIGN KEY(institution_id,course_id,assignment_id) REFERENCES auluniva.course_assignments(institution_id,course_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(institution_id,account_id,user_id) REFERENCES auluniva.student_accounts(institution_id,id,user_id) ON DELETE RESTRICT,
  FOREIGN KEY(institution_id,account_id,course_id) REFERENCES auluniva.course_enrollments(institution_id,account_id,course_id) ON DELETE RESTRICT
 );
 CREATE INDEX assignment_submissions_received ON auluniva.assignment_submissions(institution_id,course_id,assignment_id,id) WHERE state='submitted';
 CREATE FUNCTION auluniva.preserve_submitted_response() RETURNS trigger LANGUAGE plpgsql AS $$
 BEGIN IF OLD.state='submitted' THEN RAISE EXCEPTION 'Submitted responses are immutable' USING ERRCODE='23514'; END IF; RETURN NEW; END; $$;
 CREATE TRIGGER preserve_submitted_response BEFORE UPDATE ON auluniva.assignment_submissions
 FOR EACH ROW EXECUTE FUNCTION auluniva.preserve_submitted_response();
 CREATE TABLE auluniva.submission_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, course_id uuid NOT NULL,
  assignment_id uuid NOT NULL, submission_id uuid NOT NULL, actor_user_id uuid NOT NULL,
  action text NOT NULL CHECK(action IN ('draft.saved','response.submitted')),
  changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY(institution_id,course_id,assignment_id,submission_id) REFERENCES auluniva.assignment_submissions(institution_id,course_id,assignment_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
 );
 GRANT SELECT,INSERT ON auluniva.assignment_submissions TO auluniva_app;
 GRANT UPDATE(body,state,assignment_version,snapshot_title,snapshot_instructions,snapshot_due_date,version,submitted_at,updated_at) ON auluniva.assignment_submissions TO auluniva_app;
 GRANT INSERT ON auluniva.submission_events TO auluniva_app;
`);
}
export function down() {
  throw new Error(
    'Las respuestas recibidas requieren una reversión planificada sin borrar evidencia.',
  );
}
