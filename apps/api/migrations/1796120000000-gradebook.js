export function up(pgm) {
  pgm.sql(String.raw`
    CREATE TABLE auluniva.course_grade_categories (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120 AND name ~ '[^[:space:]]'),
      source text NOT NULL CHECK (source IN ('assignment','quiz','all')),
      weight_percent integer NOT NULL CHECK (weight_percent BETWEEN 0 AND 100),
      position integer NOT NULL CHECK (position > 0),
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      UNIQUE (institution_id, course_id, position),
      FOREIGN KEY (institution_id, course_id) REFERENCES auluniva.courses(institution_id, id) ON DELETE CASCADE
    );

    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.course_grade_categories TO auluniva_app;
  `);
}

export function down() {
  throw new Error('La reversión del libro de calificaciones requiere respaldo previo.');
}
