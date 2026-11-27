export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.teaching_grants DROP CONSTRAINT teaching_grants_capabilities_check;
    ALTER TABLE auluniva.teaching_grants ADD CONSTRAINT teaching_grants_capabilities_check
      CHECK(capabilities <@ ARRAY['course:read','course:update','announcement:manage','assignment:manage']::text[]
        AND 'course:read'=ANY(capabilities) AND cardinality(capabilities) BETWEEN 1 AND 4);
    CREATE TABLE auluniva.course_assignments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, course_id uuid NOT NULL,
      title text NOT NULL CHECK(char_length(title) BETWEEN 2 AND 160),
      instructions text NOT NULL CHECK(char_length(instructions) BETWEEN 1 AND 8000),
      due_date date CHECK(due_date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
      state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','published','archived')),
      version integer NOT NULL DEFAULT 1 CHECK(version>0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,course_id,id),
      FOREIGN KEY(institution_id,course_id) REFERENCES auluniva.courses(institution_id,id) ON DELETE RESTRICT
    );
    CREATE INDEX course_assignments_page ON auluniva.course_assignments(institution_id,course_id,created_at DESC,id DESC);
    CREATE TABLE auluniva.assignment_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, course_id uuid NOT NULL,
      assignment_id uuid NOT NULL, actor_user_id uuid NOT NULL,
      action text NOT NULL CHECK(action IN ('assignment.created','assignment.updated')),
      changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY(institution_id,course_id,assignment_id) REFERENCES auluniva.course_assignments(institution_id,course_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    GRANT SELECT,INSERT ON auluniva.course_assignments TO auluniva_app;
    GRANT UPDATE(title,instructions,due_date,state,version,updated_at) ON auluniva.course_assignments TO auluniva_app;
    GRANT INSERT ON auluniva.assignment_events TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'Las tareas requieren una reversión planificada sin borrar contenido o historial.',
  );
}
