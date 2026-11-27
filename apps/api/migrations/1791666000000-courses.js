export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.courses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      name varchar(160) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
      code varchar(40) NOT NULL CHECK (code ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
      description varchar(4000) NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (institution_id, code),
      UNIQUE (institution_id, id)
    );
    CREATE INDEX courses_page ON auluniva.courses (institution_id, id);
    CREATE TABLE auluniva.course_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      actor_user_id uuid NOT NULL,
      course_id uuid NOT NULL,
      action varchar(40) NOT NULL CHECK (action = 'course.created'),
      occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (institution_id, actor_user_id) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, course_id) REFERENCES auluniva.courses(institution_id, id) ON DELETE RESTRICT
    );
    CREATE INDEX course_events_institution ON auluniva.course_events (institution_id, occurred_at);
    GRANT SELECT, INSERT ON auluniva.courses TO auluniva_app;
    GRANT INSERT ON auluniva.course_events TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'Los cursos requieren una reversión planificada; no se eliminan datos automáticamente.',
  );
}
