export function up(pgm) {
  pgm.sql(String.raw`
    ALTER TABLE auluniva.teaching_grants DROP CONSTRAINT teaching_grants_capabilities_check;
    ALTER TABLE auluniva.teaching_grants ADD CONSTRAINT teaching_grants_capabilities_check CHECK (
      capabilities <@ ARRAY['course:read','course:update','announcement:manage','assignment:manage','course:structure','submission:review','submission:feedback','submission:grade']::text[]
      AND 'course:read'=ANY(capabilities) AND cardinality(capabilities) BETWEEN 1 AND 8
      AND (NOT (capabilities && ARRAY['submission:feedback','submission:grade']::text[]) OR 'submission:review'=ANY(capabilities))
    );

    CREATE TABLE auluniva.submission_grade_revisions (
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      assignment_id uuid NOT NULL,
      submission_id uuid NOT NULL,
      version integer NOT NULL CHECK (version > 0),
      previous_version integer GENERATED ALWAYS AS (NULLIF(version - 1, 0)) STORED,
      score_units integer NOT NULL CHECK (score_units BETWEEN 0 AND 10000),
      reason text,
      author_user_id uuid NOT NULL,
      published_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      PRIMARY KEY (institution_id, course_id, assignment_id, submission_id, version),
      CHECK ((version = 1 AND reason IS NULL) OR
             (version > 1 AND reason IS NOT NULL AND char_length(reason) <= 500 AND reason ~ '[^[:space:]]')),
      FOREIGN KEY (institution_id, course_id, assignment_id, submission_id)
        REFERENCES auluniva.assignment_submissions(institution_id, course_id, assignment_id, id) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, course_id, assignment_id, submission_id, previous_version)
        REFERENCES auluniva.submission_grade_revisions(institution_id, course_id, assignment_id, submission_id, version) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, author_user_id)
        REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE FUNCTION auluniva.require_submitted_grade() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM auluniva.assignment_submissions s
        WHERE (s.institution_id, s.course_id, s.assignment_id, s.id) =
              (NEW.institution_id, NEW.course_id, NEW.assignment_id, NEW.submission_id)
        AND s.state = 'submitted') THEN
        RAISE EXCEPTION 'Grade requires a submitted response in the same context' USING ERRCODE='23514';
      END IF;
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER require_submitted_grade BEFORE INSERT ON auluniva.submission_grade_revisions
      FOR EACH ROW EXECUTE FUNCTION auluniva.require_submitted_grade();

    GRANT SELECT ON auluniva.submission_grade_revisions TO auluniva_app;
    GRANT INSERT (institution_id, course_id, assignment_id, submission_id, version, score_units, reason, author_user_id)
      ON auluniva.submission_grade_revisions TO auluniva_app;
  `);
}

export function down() {
  throw new Error(
    'El historial de calificaciones requiere una reversión planificada que conserve la evidencia.',
  );
}
