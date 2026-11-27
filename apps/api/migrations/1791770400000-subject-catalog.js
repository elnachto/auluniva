export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.subjects (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      name varchar(160) NOT NULL CHECK(char_length(btrim(name)) BETWEEN 2 AND 160),
      code varchar(40) NOT NULL CHECK(code ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
      description text NOT NULL DEFAULT '' CHECK(char_length(description)<=4000),
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version>0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id), UNIQUE(institution_id,code)
    );
    CREATE INDEX subjects_catalog ON auluniva.subjects(institution_id,id);
    CREATE TABLE auluniva.subject_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL,
      subject_id uuid NOT NULL, actor_user_id uuid NOT NULL,
      action varchar(40) NOT NULL CHECK(action IN ('subject.created','subject.updated')),
      changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY(institution_id,subject_id) REFERENCES auluniva.subjects(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    CREATE INDEX subject_event_scope ON auluniva.subject_events(institution_id,occurred_at);
    GRANT SELECT,INSERT ON auluniva.subjects TO auluniva_app;
    GRANT UPDATE(name,code,description,active,version,updated_at) ON auluniva.subjects TO auluniva_app;
    GRANT INSERT ON auluniva.subject_events TO auluniva_app;
  `);
}
export function down() {
  throw new Error('Requiere una migración planificada; no se borran asignaturas o historial.');
}
