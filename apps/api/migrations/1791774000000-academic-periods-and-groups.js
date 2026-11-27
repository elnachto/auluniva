export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.academic_periods (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      name varchar(160) NOT NULL CHECK(char_length(btrim(name)) BETWEEN 2 AND 160),
      code varchar(40) NOT NULL CHECK(code ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
      starts_on date, ends_on date,
      CHECK((starts_on IS NULL AND ends_on IS NULL) OR (starts_on IS NOT NULL AND ends_on IS NOT NULL AND starts_on<=ends_on)),
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version>0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id), UNIQUE(institution_id,code)
    );
    CREATE INDEX academic_period_catalog ON auluniva.academic_periods(institution_id,id);
    CREATE TABLE auluniva.teaching_groups (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL,
      subject_id uuid NOT NULL, period_id uuid, course_id uuid,
      name varchar(160) NOT NULL CHECK(char_length(btrim(name)) BETWEEN 2 AND 160),
      code varchar(40) NOT NULL CHECK(code ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version>0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id), UNIQUE(institution_id,code),
      FOREIGN KEY(institution_id,subject_id) REFERENCES auluniva.subjects(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,period_id) REFERENCES auluniva.academic_periods(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,course_id) REFERENCES auluniva.courses(institution_id,id) ON DELETE RESTRICT
    );
    CREATE INDEX teaching_group_catalog ON auluniva.teaching_groups(institution_id,id);
    CREATE TABLE auluniva.academic_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL,
      period_id uuid, group_id uuid, actor_user_id uuid NOT NULL,
      action varchar(40) NOT NULL CHECK(action IN ('period.created','period.updated','group.created','group.updated')),
      CHECK((action IN ('period.created','period.updated') AND period_id IS NOT NULL AND group_id IS NULL)
         OR (action IN ('group.created','group.updated') AND group_id IS NOT NULL AND period_id IS NULL)),
      changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY(institution_id,period_id) REFERENCES auluniva.academic_periods(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,group_id) REFERENCES auluniva.teaching_groups(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    CREATE INDEX academic_event_scope ON auluniva.academic_events(institution_id,occurred_at);
    GRANT SELECT,INSERT ON auluniva.academic_periods,auluniva.teaching_groups TO auluniva_app;
    GRANT UPDATE(name,code,starts_on,ends_on,active,version,updated_at) ON auluniva.academic_periods TO auluniva_app;
    GRANT UPDATE(name,code,course_id,active,version,updated_at) ON auluniva.teaching_groups TO auluniva_app;
    GRANT INSERT ON auluniva.academic_events TO auluniva_app;
  `);
}
export function down() {
  throw new Error('Requiere una migración planificada; no se borran periodos, grupos o historial.');
}
