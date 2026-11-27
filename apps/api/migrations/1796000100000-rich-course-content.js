export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.course_units ADD COLUMN content_format text NOT NULL DEFAULT 'plain' CHECK(content_format IN ('plain','html'));
    ALTER TABLE auluniva.course_assignments ADD COLUMN content_format text NOT NULL DEFAULT 'plain' CHECK(content_format IN ('plain','html'));
    ALTER TABLE auluniva.course_announcements ADD COLUMN content_format text NOT NULL DEFAULT 'plain' CHECK(content_format IN ('plain','html'));
    ALTER TABLE auluniva.assignment_submissions ADD COLUMN snapshot_content_format text NOT NULL DEFAULT 'plain' CHECK(snapshot_content_format IN ('plain','html'));
    GRANT UPDATE(content_format) ON auluniva.course_units,auluniva.course_assignments,auluniva.course_announcements TO auluniva_app;
    GRANT UPDATE(snapshot_content_format) ON auluniva.assignment_submissions TO auluniva_app;
  `);
}

export function down() {
  throw new Error('Content formats and immutable receipts require a planned rollback.');
}
