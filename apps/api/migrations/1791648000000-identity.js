export function up(pgm) {
  pgm.sql(`
    CREATE TABLE auluniva.users (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name varchar(160) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
      email varchar(254) NOT NULL UNIQUE CHECK (email = lower(btrim(email))),
      password_hash text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE auluniva.institution_memberships (
      institution_id uuid NOT NULL REFERENCES auluniva.institutions(id) ON DELETE RESTRICT,
      user_id uuid NOT NULL REFERENCES auluniva.users(id) ON DELETE RESTRICT,
      role varchar(32) NOT NULL CHECK (role = 'administrator'),
      PRIMARY KEY (institution_id, user_id)
    );
    ALTER TABLE auluniva.installation_settings ADD COLUMN administrator_user_id uuid;
    ALTER TABLE auluniva.installation_settings ADD CONSTRAINT installation_administrator_membership
      FOREIGN KEY (institution_id, administrator_user_id)
      REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT;
    CREATE TABLE auluniva.sessions (
      token_hash char(64) PRIMARY KEY CHECK (token_hash ~ '^[a-f0-9]{64}$'),
      institution_id uuid NOT NULL,
      user_id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
      FOREIGN KEY (institution_id, user_id)
        REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );
    CREATE INDEX sessions_expiry ON auluniva.sessions (expires_at);
    CREATE TABLE auluniva.auth_attempts (
      key_hash char(64) PRIMARY KEY,
      attempts integer NOT NULL CHECK (attempts > 0),
      resets_at timestamptz NOT NULL
    );
    CREATE INDEX auth_attempts_expiry ON auluniva.auth_attempts (resets_at);
    GRANT SELECT, INSERT ON auluniva.users, auluniva.institution_memberships TO auluniva_app;
    GRANT SELECT, INSERT, DELETE ON auluniva.sessions TO auluniva_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.auth_attempts TO auluniva_app;
    GRANT UPDATE (administrator_user_id) ON auluniva.installation_settings TO auluniva_app;
  `);
}

export function down() {
  throw new Error(
    'Las cuentas requieren una reversión planificada; no se eliminan automáticamente.',
  );
}
