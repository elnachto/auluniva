export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.teaching_group_members (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL,
      group_id uuid NOT NULL, account_id uuid NOT NULL,
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version>0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id,group_id,account_id), UNIQUE(institution_id,group_id,account_id),
      FOREIGN KEY(institution_id,group_id) REFERENCES auluniva.teaching_groups(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,account_id) REFERENCES auluniva.student_accounts(institution_id,id) ON DELETE RESTRICT
    );
    CREATE INDEX teaching_group_member_page ON auluniva.teaching_group_members(institution_id,group_id,id);
    CREATE TABLE auluniva.group_member_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL,
      member_id uuid NOT NULL, group_id uuid NOT NULL, account_id uuid NOT NULL, actor_user_id uuid NOT NULL,
      action text NOT NULL CHECK(action IN ('member.added','member.updated')),
      changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY(institution_id,member_id,group_id,account_id)
        REFERENCES auluniva.teaching_group_members(institution_id,id,group_id,account_id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    CREATE INDEX group_member_event_scope ON auluniva.group_member_events(institution_id,group_id,occurred_at);
    GRANT SELECT,INSERT ON auluniva.teaching_group_members TO auluniva_app;
    GRANT UPDATE(active,version,updated_at) ON auluniva.teaching_group_members TO auluniva_app;
    GRANT INSERT ON auluniva.group_member_events TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'Las pertenencias y su historial requieren una reversión planificada sin borrar datos.',
  );
}
