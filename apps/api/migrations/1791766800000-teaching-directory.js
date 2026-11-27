export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.responsibilities DROP CONSTRAINT responsibilities_capabilities_check;
    ALTER TABLE auluniva.responsibilities ADD CONSTRAINT responsibilities_capabilities_check CHECK (
      capabilities <@ ARRAY['organization:read','organization:update','organization:create','teacher:read','teacher:manage']::text[]
      AND 'organization:read'=ANY(capabilities)
      AND (NOT ('teacher:manage'=ANY(capabilities)) OR 'teacher:read'=ANY(capabilities))
    );
    CREATE TABLE auluniva.teachers (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, unit_id uuid NOT NULL,
      name varchar(160) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
      email varchar(254) CHECK (email IS NULL OR (email=lower(btrim(email)) AND char_length(email) BETWEEN 3 AND 254)),
      category varchar(100) NOT NULL DEFAULT '' CHECK (category=btrim(category)),
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK (version>0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id),
      FOREIGN KEY(institution_id,unit_id) REFERENCES auluniva.organizational_units(institution_id,id) ON DELETE RESTRICT
    );
    CREATE INDEX teachers_area ON auluniva.teachers(institution_id,unit_id,id);
    CREATE TABLE auluniva.teacher_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, teacher_id uuid NOT NULL,
      actor_user_id uuid NOT NULL, action varchar(40) NOT NULL CHECK(action IN ('teacher.created','teacher.updated')),
      changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY(institution_id,teacher_id) REFERENCES auluniva.teachers(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    CREATE INDEX teacher_event_scope ON auluniva.teacher_events(institution_id,occurred_at);
    GRANT SELECT,INSERT ON auluniva.teachers TO auluniva_app;
    GRANT UPDATE(name,email,category,active,version,updated_at) ON auluniva.teachers TO auluniva_app;
    GRANT INSERT ON auluniva.teacher_events TO auluniva_app;
  `);
}
export function down() {
  throw new Error('Requiere una migración planificada; no se borran docentes ni historial.');
}
