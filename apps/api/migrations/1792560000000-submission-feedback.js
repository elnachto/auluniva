export function up(pgm) {
  pgm.sql(`
 ALTER TABLE auluniva.teaching_grants DROP CONSTRAINT teaching_grants_capabilities_check;
 ALTER TABLE auluniva.teaching_grants ADD CONSTRAINT teaching_grants_capabilities_check
 CHECK(capabilities <@ ARRAY['course:read','course:update','announcement:manage','assignment:manage','course:structure','submission:review','submission:feedback']::text[]
 AND 'course:read'=ANY(capabilities) AND cardinality(capabilities) BETWEEN 1 AND 7
 AND (NOT ('submission:feedback'=ANY(capabilities)) OR 'submission:review'=ANY(capabilities)));
 CREATE TABLE auluniva.submission_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, course_id uuid NOT NULL,
  assignment_id uuid NOT NULL, submission_id uuid NOT NULL, author_user_id uuid NOT NULL,
  body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 4000 AND length(btrim(body,E' \t\r\n'))>0),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(institution_id,course_id,assignment_id,submission_id),
  FOREIGN KEY(institution_id,course_id,assignment_id,submission_id) REFERENCES auluniva.assignment_submissions(institution_id,course_id,assignment_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(institution_id,author_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
 );
 CREATE FUNCTION auluniva.require_submitted_feedback() RETURNS trigger LANGUAGE plpgsql AS $$
 BEGIN
  IF NOT EXISTS(SELECT 1 FROM auluniva.assignment_submissions s WHERE s.institution_id=NEW.institution_id AND s.course_id=NEW.course_id AND s.assignment_id=NEW.assignment_id AND s.id=NEW.submission_id AND s.state='submitted') THEN
   RAISE EXCEPTION 'Feedback requires a submitted response in the same context' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
 END; $$;
 CREATE TRIGGER require_submitted_feedback BEFORE INSERT ON auluniva.submission_feedback FOR EACH ROW EXECUTE FUNCTION auluniva.require_submitted_feedback();
 GRANT SELECT,INSERT ON auluniva.submission_feedback TO auluniva_app;
 ALTER TABLE auluniva.submission_events DROP CONSTRAINT submission_events_action_check;
 ALTER TABLE auluniva.submission_events ADD CONSTRAINT submission_events_action_check CHECK(action IN ('draft.saved','response.submitted','feedback.published'));
`);
}
export function down() {
  throw new Error(
    'Las devoluciones publicadas requieren una reversión planificada sin borrar evidencia.',
  );
}
