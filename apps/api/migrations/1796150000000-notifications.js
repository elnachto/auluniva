export function up(pgm) {
  pgm.sql(String.raw`
    CREATE TABLE auluniva.notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      user_id uuid NOT NULL,
      kind text NOT NULL CHECK (
        kind IN ('assignment_new','grade_published','feedback_received','forum_reply','deadline_24h')
      ),
      title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
      body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 600),
      href text NOT NULL DEFAULT '' CHECK (char_length(href) <= 300),
      dedupe_key text,
      read_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      FOREIGN KEY (institution_id, user_id)
        REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX idx_notifications_dedupe
      ON auluniva.notifications (institution_id, user_id, dedupe_key)
      WHERE dedupe_key IS NOT NULL;

    CREATE INDEX idx_notifications_user_unread
      ON auluniva.notifications (institution_id, user_id, read_at, created_at DESC);

    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.notifications TO auluniva_app;
  `);
}

export function down() {
  throw new Error('La reversión de notificaciones requiere respaldo previo.');
}
