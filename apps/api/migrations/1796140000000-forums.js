export function up(pgm) {
  pgm.sql(String.raw`
    CREATE TABLE auluniva.course_forums (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160 AND title ~ '[^[:space:]]'),
      description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
      kind text NOT NULL DEFAULT 'discussion' CHECK (kind IN ('discussion','announcements')),
      created_by uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      UNIQUE (institution_id, course_id, id),
      FOREIGN KEY (institution_id, course_id) REFERENCES auluniva.courses(institution_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, created_by) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE TABLE auluniva.forum_topics (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      forum_id uuid NOT NULL,
      author_user_id uuid NOT NULL,
      title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200 AND title ~ '[^[:space:]]'),
      body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 8000 AND body ~ '[^[:space:]]'),
      pinned boolean NOT NULL DEFAULT false,
      locked boolean NOT NULL DEFAULT false,
      hidden boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      UNIQUE (institution_id, course_id, forum_id, id),
      FOREIGN KEY (institution_id, course_id, forum_id) REFERENCES auluniva.course_forums(institution_id, course_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, author_user_id) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE TABLE auluniva.forum_posts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      forum_id uuid NOT NULL,
      topic_id uuid NOT NULL,
      parent_post_id uuid,
      author_user_id uuid NOT NULL,
      body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 6000 AND body ~ '[^[:space:]]'),
      hidden boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      UNIQUE (institution_id, course_id, forum_id, topic_id, id),
      FOREIGN KEY (institution_id, course_id, forum_id, topic_id) REFERENCES auluniva.forum_topics(institution_id, course_id, forum_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, course_id, forum_id, topic_id, parent_post_id) REFERENCES auluniva.forum_posts(institution_id, course_id, forum_id, topic_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, author_user_id) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE INDEX idx_course_forums_course ON auluniva.course_forums (institution_id, course_id, created_at);
    CREATE INDEX idx_forum_topics_forum ON auluniva.forum_topics (institution_id, course_id, forum_id, pinned DESC, created_at DESC);
    CREATE INDEX idx_forum_posts_topic ON auluniva.forum_posts (institution_id, course_id, forum_id, topic_id, created_at ASC);

    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.course_forums TO auluniva_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.forum_topics TO auluniva_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.forum_posts TO auluniva_app;
  `);
}

export function down() {
  throw new Error('La reversión de foros requiere respaldo previo.');
}
