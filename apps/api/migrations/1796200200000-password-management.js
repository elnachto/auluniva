export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.password_resets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, user_id uuid NOT NULL,
      student_account_id uuid, teaching_account_id uuid, created_by uuid NOT NULL,
      token_hash char(64) UNIQUE NOT NULL CHECK(token_hash ~ '^[a-f0-9]{64}$'),
      created_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NOT NULL CHECK(expires_at > created_at),
      consumed_at timestamptz, revoked_at timestamptz,
      CHECK((student_account_id IS NULL) <> (teaching_account_id IS NULL)),
      FOREIGN KEY(institution_id,student_account_id,user_id) REFERENCES auluniva.student_accounts(institution_id,id,user_id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,teaching_account_id,user_id) REFERENCES auluniva.teaching_accounts(institution_id,id,user_id) ON DELETE RESTRICT,
      FOREIGN KEY(institution_id,created_by) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
    );
    CREATE INDEX password_resets_user ON auluniva.password_resets(institution_id,user_id);
    GRANT SELECT,INSERT ON auluniva.password_resets TO auluniva_app;
    GRANT UPDATE(revoked_at) ON auluniva.password_resets TO auluniva_app;

    CREATE FUNCTION auluniva.change_password(p_session_hash text,p_current_hash text,p_new_hash text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
    DECLARE current_session record;
    BEGIN
      IF p_new_hash !~ '^scrypt-v1:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{86}$' THEN RETURN false; END IF;
      SELECT institution_id,user_id INTO current_session FROM auluniva.sessions WHERE token_hash=p_session_hash;
      IF NOT FOUND THEN RETURN false; END IF;
      PERFORM pg_advisory_xact_lock(hashtextextended(current_session.institution_id::text,1791673200));
      PERFORM 1 FROM auluniva.sessions WHERE token_hash=p_session_hash AND expires_at>now();
      IF NOT FOUND THEN RETURN false; END IF;
      UPDATE auluniva.users SET password_hash=p_new_hash WHERE id=current_session.user_id AND password_hash=p_current_hash;
      IF NOT FOUND THEN RETURN false; END IF;
      DELETE FROM auluniva.sessions WHERE user_id=current_session.user_id AND token_hash<>p_session_hash;
      UPDATE auluniva.password_resets SET revoked_at=now()
        WHERE user_id=current_session.user_id AND consumed_at IS NULL AND revoked_at IS NULL;
      RETURN true;
    END; $$;
    REVOKE ALL ON FUNCTION auluniva.change_password(text,text,text) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION auluniva.change_password(text,text,text) TO auluniva_app;

    CREATE FUNCTION auluniva.reset_password(p_token_hash text,p_password_hash text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
    DECLARE reset record;
    BEGIN
      IF p_token_hash !~ '^[a-f0-9]{64}$' OR p_password_hash !~ '^scrypt-v1:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{86}$' THEN RETURN false; END IF;
      SELECT institution_id INTO reset FROM auluniva.password_resets WHERE token_hash=p_token_hash;
      IF NOT FOUND THEN RETURN false; END IF;
      PERFORM pg_advisory_xact_lock(hashtextextended(reset.institution_id::text,1791673200));
      SELECT p.* INTO reset FROM auluniva.password_resets p
        JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(p.institution_id,p.user_id)
        JOIN auluniva.installation_settings s ON s.institution_id=p.institution_id AND s.singleton
        WHERE p.token_hash=p_token_hash AND p.consumed_at IS NULL AND p.revoked_at IS NULL AND p.expires_at>now()
          AND m.activated_at IS NOT NULL AND (
            (m.role='student' AND EXISTS(SELECT 1 FROM auluniva.student_accounts a
              WHERE (a.institution_id,a.id,a.user_id)=(p.institution_id,p.student_account_id,p.user_id) AND a.active))
            OR (m.role='staff' AND EXISTS(SELECT 1 FROM auluniva.teaching_accounts a
              JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id)
              WHERE (a.institution_id,a.id,a.user_id)=(p.institution_id,p.teaching_account_id,p.user_id) AND a.active AND t.active)))
        FOR UPDATE OF p;
      IF NOT FOUND THEN RETURN false; END IF;
      UPDATE auluniva.users SET password_hash=p_password_hash WHERE id=reset.user_id;
      DELETE FROM auluniva.sessions WHERE user_id=reset.user_id;
      UPDATE auluniva.password_resets SET consumed_at=now() WHERE id=reset.id;
      UPDATE auluniva.password_resets SET revoked_at=now()
        WHERE user_id=reset.user_id AND consumed_at IS NULL AND revoked_at IS NULL;
      RETURN true;
    END; $$;
    REVOKE ALL ON FUNCTION auluniva.reset_password(text,text) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION auluniva.reset_password(text,text) TO auluniva_app;
  `);
}

export function down() {
  throw new Error(
    'La gestión de contraseñas requiere una reversión planificada sin borrar la auditoría.',
  );
}
