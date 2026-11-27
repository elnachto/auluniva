export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.teaching_accounts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL,
      teacher_id uuid NOT NULL, user_id uuid NOT NULL, active boolean NOT NULL DEFAULT true,
      version integer NOT NULL DEFAULT 1 CHECK(version>0), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id), UNIQUE(institution_id,id,user_id), UNIQUE(institution_id,teacher_id),
      FOREIGN KEY(institution_id,teacher_id) REFERENCES auluniva.teachers(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    CREATE INDEX teaching_accounts_user ON auluniva.teaching_accounts(institution_id,user_id) WHERE active;
    CREATE TABLE auluniva.teaching_invitations (
      institution_id uuid NOT NULL, account_id uuid NOT NULL, user_id uuid NOT NULL,
      token_hash char(64) UNIQUE NOT NULL CHECK(token_hash ~ '^[a-f0-9]{64}$'), expires_at timestamptz NOT NULL, consumed_at timestamptz,
      PRIMARY KEY(institution_id,account_id),
      FOREIGN KEY(institution_id,account_id,user_id) REFERENCES auluniva.teaching_accounts(institution_id,id,user_id) ON DELETE RESTRICT
    );
    CREATE TABLE auluniva.teaching_grants (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, account_id uuid NOT NULL, course_id uuid NOT NULL,
      capabilities text[] NOT NULL CHECK(capabilities <@ ARRAY['course:read','course:update']::text[] AND 'course:read'=ANY(capabilities) AND cardinality(capabilities) BETWEEN 1 AND 2),
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version>0), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id), UNIQUE(institution_id,account_id,course_id),
      FOREIGN KEY(institution_id,account_id) REFERENCES auluniva.teaching_accounts(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,course_id) REFERENCES auluniva.courses(institution_id,id) ON DELETE RESTRICT
    );
    CREATE INDEX teaching_grants_course ON auluniva.teaching_grants(institution_id,course_id,id);
    CREATE TABLE auluniva.teaching_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, account_id uuid NOT NULL, grant_id uuid,
      actor_user_id uuid NOT NULL, action text NOT NULL CHECK(action IN ('account.invited','account.updated','invitation.reissued','account.activated','grant.created','grant.updated')),
      changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT now(),
      CHECK((grant_id IS NOT NULL)=(action IN ('grant.created','grant.updated'))),
      FOREIGN KEY(institution_id,account_id) REFERENCES auluniva.teaching_accounts(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,grant_id) REFERENCES auluniva.teaching_grants(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    GRANT SELECT,INSERT ON auluniva.teaching_accounts,auluniva.teaching_invitations,auluniva.teaching_grants TO auluniva_app;
    GRANT UPDATE(active,version,updated_at) ON auluniva.teaching_accounts TO auluniva_app;
    GRANT UPDATE(token_hash,expires_at,consumed_at) ON auluniva.teaching_invitations TO auluniva_app;
    GRANT UPDATE(capabilities,active,version,updated_at) ON auluniva.teaching_grants TO auluniva_app;
    GRANT INSERT ON auluniva.teaching_events TO auluniva_app;
    ALTER TABLE auluniva.courses ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK(version>0), ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
    ALTER TABLE auluniva.course_events DROP CONSTRAINT course_events_action_check;
    ALTER TABLE auluniva.course_events ADD CONSTRAINT course_events_action_check CHECK(action IN ('course.created','course.updated'));
    ALTER TABLE auluniva.course_events ADD COLUMN changes jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(changes)='object');
    GRANT UPDATE(name,description,version,updated_at) ON auluniva.courses TO auluniva_app;
    CREATE FUNCTION auluniva.activate_teacher(p_token_hash text,p_password_hash text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
    DECLARE invitation record;
    BEGIN
      IF p_token_hash !~ '^[a-f0-9]{64}$' OR p_password_hash !~ '^scrypt-v1:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{86}$' THEN RETURN false; END IF;
      SELECT institution_id INTO invitation FROM auluniva.teaching_invitations WHERE token_hash=p_token_hash;
      IF NOT FOUND THEN RETURN false; END IF;
      PERFORM pg_advisory_xact_lock(hashtextextended(invitation.institution_id::text,1791673200));
      SELECT i.* INTO invitation FROM auluniva.teaching_invitations i
        JOIN auluniva.teaching_accounts a ON (a.institution_id,a.id,a.user_id)=(i.institution_id,i.account_id,i.user_id)
        JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id)
        JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(i.institution_id,i.user_id)
        JOIN auluniva.installation_settings s ON s.institution_id=i.institution_id AND s.singleton
        WHERE i.token_hash=p_token_hash AND i.consumed_at IS NULL AND i.expires_at>now() AND a.active AND t.active
          AND m.role='staff' AND m.activated_at IS NULL
          AND NOT EXISTS(SELECT 1 FROM auluniva.institution_memberships other WHERE other.user_id=i.user_id AND other.activated_at IS NOT NULL)
        FOR UPDATE OF i;
      IF NOT FOUND THEN RETURN false; END IF;
      UPDATE auluniva.users SET password_hash=p_password_hash WHERE id=invitation.user_id;
      UPDATE auluniva.institution_memberships SET activated_at=now() WHERE institution_id=invitation.institution_id AND user_id=invitation.user_id;
      UPDATE auluniva.teaching_invitations SET consumed_at=now() WHERE institution_id=invitation.institution_id AND account_id=invitation.account_id;
      INSERT INTO auluniva.teaching_events(institution_id,account_id,actor_user_id,action,changes)
        VALUES(invitation.institution_id,invitation.account_id,invitation.user_id,'account.activated','{}');
      RETURN true;
    END; $$;
    REVOKE ALL ON FUNCTION auluniva.activate_teacher(text,text) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION auluniva.activate_teacher(text,text) TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'El acceso docente requiere una reversión planificada sin borrar cuentas o permisos.',
  );
}
