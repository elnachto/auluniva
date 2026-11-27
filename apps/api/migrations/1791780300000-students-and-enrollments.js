export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.institution_memberships DROP CONSTRAINT institution_memberships_role_check;
    ALTER TABLE auluniva.institution_memberships ADD CONSTRAINT institution_memberships_role_check CHECK(role IN ('administrator','staff','student'));
    CREATE TABLE auluniva.student_accounts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, user_id uuid NOT NULL,
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version>0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id), UNIQUE(institution_id,user_id), UNIQUE(institution_id,id,user_id),
      FOREIGN KEY(institution_id,user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    CREATE TABLE auluniva.student_invitations (
      institution_id uuid NOT NULL, account_id uuid NOT NULL, user_id uuid NOT NULL,
      token_hash char(64) UNIQUE NOT NULL CHECK(token_hash ~ '^[a-f0-9]{64}$'), expires_at timestamptz NOT NULL, consumed_at timestamptz,
      PRIMARY KEY(institution_id,account_id),
      FOREIGN KEY(institution_id,account_id,user_id) REFERENCES auluniva.student_accounts(institution_id,id,user_id) ON DELETE RESTRICT
    );
    CREATE TABLE auluniva.course_enrollments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, account_id uuid NOT NULL, course_id uuid NOT NULL,
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version>0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(institution_id,id), UNIQUE(institution_id,id,account_id), UNIQUE(institution_id,account_id,course_id),
      FOREIGN KEY(institution_id,account_id) REFERENCES auluniva.student_accounts(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,course_id) REFERENCES auluniva.courses(institution_id,id) ON DELETE RESTRICT
    );
    CREATE INDEX course_enrollments_course ON auluniva.course_enrollments(institution_id,course_id,id);
    CREATE TABLE auluniva.student_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, account_id uuid NOT NULL, enrollment_id uuid,
      actor_user_id uuid NOT NULL, action text NOT NULL CHECK(action IN ('account.invited','account.updated','invitation.reissued','account.activated','enrollment.created','enrollment.updated')),
      changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT now(),
      CHECK((enrollment_id IS NOT NULL)=(action IN ('enrollment.created','enrollment.updated'))),
      FOREIGN KEY(institution_id,account_id) REFERENCES auluniva.student_accounts(institution_id,id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,enrollment_id,account_id) REFERENCES auluniva.course_enrollments(institution_id,id,account_id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    GRANT SELECT,INSERT ON auluniva.student_accounts,auluniva.student_invitations,auluniva.course_enrollments TO auluniva_app;
    GRANT UPDATE(active,version,updated_at) ON auluniva.student_accounts,auluniva.course_enrollments TO auluniva_app;
    GRANT UPDATE(token_hash,expires_at,consumed_at) ON auluniva.student_invitations TO auluniva_app;
    GRANT INSERT ON auluniva.student_events TO auluniva_app;
    CREATE FUNCTION auluniva.activate_student(p_token_hash text,p_password_hash text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
    DECLARE invitation record;
    BEGIN
      IF p_token_hash !~ '^[a-f0-9]{64}$' OR p_password_hash !~ '^scrypt-v1:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{86}$' THEN RETURN false; END IF;
      SELECT institution_id INTO invitation FROM auluniva.student_invitations WHERE token_hash=p_token_hash;
      IF NOT FOUND THEN RETURN false; END IF;
      PERFORM pg_advisory_xact_lock(hashtextextended(invitation.institution_id::text,1791673200));
      SELECT i.* INTO invitation FROM auluniva.student_invitations i
        JOIN auluniva.student_accounts a ON (a.institution_id,a.id,a.user_id)=(i.institution_id,i.account_id,i.user_id)
        JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(i.institution_id,i.user_id)
        JOIN auluniva.installation_settings s ON s.institution_id=i.institution_id AND s.singleton
        WHERE i.token_hash=p_token_hash AND i.consumed_at IS NULL AND i.expires_at>now() AND a.active
          AND m.role='student' AND m.activated_at IS NULL
          AND NOT EXISTS(SELECT 1 FROM auluniva.institution_memberships other WHERE other.user_id=i.user_id AND other.activated_at IS NOT NULL)
        FOR UPDATE OF i;
      IF NOT FOUND THEN RETURN false; END IF;
      UPDATE auluniva.users SET password_hash=p_password_hash WHERE id=invitation.user_id;
      UPDATE auluniva.institution_memberships SET activated_at=now() WHERE institution_id=invitation.institution_id AND user_id=invitation.user_id;
      UPDATE auluniva.student_invitations SET consumed_at=now() WHERE institution_id=invitation.institution_id AND account_id=invitation.account_id;
      INSERT INTO auluniva.student_events(institution_id,account_id,actor_user_id,action,changes) VALUES(invitation.institution_id,invitation.account_id,invitation.user_id,'account.activated','{}');
      RETURN true;
    END; $$;
    REVOKE ALL ON FUNCTION auluniva.activate_student(text,text) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION auluniva.activate_student(text,text) TO auluniva_app;
  `);
}
export function down() {
  throw new Error('Las cuentas y matrículas requieren una reversión planificada sin borrar datos.');
}
