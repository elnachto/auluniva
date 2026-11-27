export function up(pgm) {
  pgm.sql(String.raw`
    CREATE TABLE auluniva.submission_attachments (
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      assignment_id uuid NOT NULL,
      submission_id uuid NOT NULL,
      file_id uuid NOT NULL,
      position integer NOT NULL CHECK (position BETWEEN 1 AND 5),
      attached_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      PRIMARY KEY (institution_id, course_id, assignment_id, submission_id, file_id),
      UNIQUE (institution_id, course_id, assignment_id, submission_id, position),
      FOREIGN KEY (institution_id, course_id, assignment_id, submission_id)
        REFERENCES auluniva.assignment_submissions(institution_id, course_id, assignment_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, course_id, file_id)
        REFERENCES auluniva.stored_files(institution_id, course_id, id) ON DELETE RESTRICT
    );

    CREATE INDEX idx_submission_attachments_file
      ON auluniva.submission_attachments (institution_id, course_id, file_id);

    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.submission_attachments TO auluniva_app;
  `);
}

export function down() {
  throw new Error('La reversión de adjuntos de entrega requiere respaldo previo.');
}
