export function up(pgm) {
  pgm.sql(String.raw`
    CREATE TABLE auluniva.stored_files (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      owner_user_id uuid NOT NULL,
      purpose text NOT NULL CHECK (purpose IN ('material','submission','general')),
      original_name text NOT NULL CHECK (char_length(original_name) BETWEEN 1 AND 255),
      mime_type text NOT NULL CHECK (char_length(mime_type) BETWEEN 3 AND 120),
      byte_size integer NOT NULL CHECK (byte_size BETWEEN 1 AND 26214400),
      sha256 text NOT NULL CHECK (char_length(sha256) = 64),
      storage_key text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      UNIQUE (institution_id, course_id, id),
      FOREIGN KEY (institution_id, course_id) REFERENCES auluniva.courses(institution_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, owner_user_id) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE TABLE auluniva.course_materials (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      unit_id uuid,
      title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200 AND title ~ '[^[:space:]]'),
      description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
      kind text NOT NULL CHECK (kind IN ('file','link')),
      file_id uuid,
      external_url text,
      state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','published')),
      position integer NOT NULL DEFAULT 1 CHECK (position > 0),
      created_by uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      CHECK ((kind = 'file' AND file_id IS NOT NULL AND external_url IS NULL) OR
             (kind = 'link' AND external_url IS NOT NULL AND file_id IS NULL)),
      FOREIGN KEY (institution_id, course_id) REFERENCES auluniva.courses(institution_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, course_id, unit_id) REFERENCES auluniva.course_units(institution_id, course_id, id) ON DELETE SET NULL,
      FOREIGN KEY (institution_id, course_id, file_id) REFERENCES auluniva.stored_files(institution_id, course_id, id) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, created_by) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE INDEX idx_course_materials_course ON auluniva.course_materials (institution_id, course_id, unit_id, position);
    CREATE INDEX idx_stored_files_course ON auluniva.stored_files (institution_id, course_id, purpose);

    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.stored_files TO auluniva_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.course_materials TO auluniva_app;
  `);
}

export function down() {
  throw new Error('La reversión de archivos y materiales requiere respaldo previo del almacenamiento.');
}
