export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.institution_memberships DROP CONSTRAINT institution_memberships_role_check;
    ALTER TABLE auluniva.institution_memberships ADD CONSTRAINT institution_memberships_role_check CHECK (role IN ('administrator', 'staff'));
    ALTER TABLE auluniva.institution_memberships ADD COLUMN activated_at timestamptz DEFAULT now();
    CREATE TABLE auluniva.responsibilities (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, user_id uuid NOT NULL,
      unit_id uuid NOT NULL, title varchar(100) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 100),
      capabilities text[] NOT NULL CHECK (capabilities <@ ARRAY['organization:read','organization:update','organization:create']::text[] AND 'organization:read' = ANY(capabilities)),
      include_descendants boolean NOT NULL DEFAULT false,
      active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (institution_id, id),
      CHECK (NOT ('organization:create' = ANY(capabilities)) OR include_descendants),
      FOREIGN KEY (institution_id, user_id) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, unit_id) REFERENCES auluniva.organizational_units(institution_id, id) ON DELETE RESTRICT
    );
    CREATE INDEX responsibility_actor_scope ON auluniva.responsibilities(institution_id, user_id) WHERE active;
    CREATE INDEX responsibility_unit ON auluniva.responsibilities(institution_id, unit_id, id);
    CREATE TABLE auluniva.member_invitations (
      institution_id uuid NOT NULL, user_id uuid NOT NULL, responsibility_id uuid NOT NULL,
      token_hash char(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
      expires_at timestamptz NOT NULL, consumed_at timestamptz,
      PRIMARY KEY (institution_id, user_id),
      FOREIGN KEY (institution_id, user_id) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, responsibility_id) REFERENCES auluniva.responsibilities(institution_id, id) ON DELETE RESTRICT
    );
    CREATE TABLE auluniva.responsibility_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, responsibility_id uuid NOT NULL,
      actor_user_id uuid NOT NULL, action varchar(40) NOT NULL CHECK (action IN ('invited','updated','invitation.reissued','account.activated')),
      changes jsonb NOT NULL CHECK (jsonb_typeof(changes) = 'object'), occurred_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (institution_id, responsibility_id) REFERENCES auluniva.responsibilities(institution_id, id) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, actor_user_id) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );
    CREATE INDEX responsibility_event_scope ON auluniva.responsibility_events(institution_id, occurred_at);
    GRANT SELECT, INSERT ON auluniva.responsibilities, auluniva.member_invitations TO auluniva_app;
    GRANT UPDATE (unit_id,title,capabilities,include_descendants,active,version,updated_at) ON auluniva.responsibilities TO auluniva_app;
    GRANT UPDATE (token_hash,expires_at,consumed_at) ON auluniva.member_invitations TO auluniva_app;
    GRANT INSERT ON auluniva.responsibility_events TO auluniva_app;

    -- El rol API no obtiene UPDATE general de contraseñas ni de pertenencias.
    CREATE FUNCTION auluniva.activate_member(p_token_hash text, p_password_hash text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
    DECLARE invitation record;
    BEGIN
      IF p_token_hash !~ '^[a-f0-9]{64}$' OR p_password_hash !~ '^scrypt-v1:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{86}$' THEN RETURN false; END IF;
      SELECT i.institution_id INTO invitation FROM auluniva.member_invitations i WHERE i.token_hash = p_token_hash;
      IF NOT FOUND THEN RETURN false; END IF;
      PERFORM pg_advisory_xact_lock(hashtextextended(invitation.institution_id::text, 1791673200));
      SELECT i.* INTO invitation FROM auluniva.member_invitations i
        JOIN auluniva.institution_memberships m ON m.institution_id = i.institution_id AND m.user_id = i.user_id
        JOIN auluniva.responsibilities r ON r.institution_id = i.institution_id AND r.id = i.responsibility_id AND r.user_id = i.user_id
        JOIN auluniva.installation_settings s ON s.institution_id = i.institution_id AND s.singleton
        WHERE i.token_hash = p_token_hash AND i.consumed_at IS NULL AND i.expires_at > now()
          AND m.role = 'staff' AND m.activated_at IS NULL AND r.active FOR UPDATE OF i;
      IF NOT FOUND THEN RETURN false; END IF;
      UPDATE auluniva.users SET password_hash = p_password_hash WHERE id = invitation.user_id;
      UPDATE auluniva.institution_memberships SET activated_at = now() WHERE institution_id = invitation.institution_id AND user_id = invitation.user_id;
      UPDATE auluniva.member_invitations SET consumed_at = now() WHERE institution_id = invitation.institution_id AND user_id = invitation.user_id;
      INSERT INTO auluniva.responsibility_events(institution_id,responsibility_id,actor_user_id,action,changes)
        VALUES (invitation.institution_id, invitation.responsibility_id, invitation.user_id, 'account.activated', '{}');
      RETURN true;
    END; $$;
    REVOKE ALL ON FUNCTION auluniva.activate_member(text,text) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION auluniva.activate_member(text,text) TO auluniva_app;
  `);
}
export function down() {
  throw new Error(
    'La revocación requiere una migración planificada; no se borran cuentas o asignaciones.',
  );
}
