export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.organizational_units
      ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      ADD COLUMN updated_at timestamptz;
    UPDATE auluniva.organizational_units SET updated_at = created_at;
    ALTER TABLE auluniva.organizational_units ALTER COLUMN updated_at SET DEFAULT now(), ALTER COLUMN updated_at SET NOT NULL;
    ALTER TABLE auluniva.organization_events
      DROP CONSTRAINT organization_events_action_check,
      ADD COLUMN changes jsonb,
      ADD CONSTRAINT organization_events_action_check CHECK (action IN ('unit.created', 'unit.updated')),
      ADD CONSTRAINT organization_events_changes_check CHECK (
        (action = 'unit.created' AND changes IS NULL) OR
        (action = 'unit.updated' AND changes IS NOT NULL AND jsonb_typeof(changes) = 'object')
      );
    GRANT UPDATE (name, code, kind, version, updated_at) ON auluniva.organizational_units TO auluniva_app;
  `);
}

export function down() {
  throw new Error(
    'La edición y su historial requieren una reversión planificada; no se eliminan datos automáticamente.',
  );
}
