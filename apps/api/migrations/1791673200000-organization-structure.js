export function up(pgm) {
  pgm.sql(`
    ALTER TABLE auluniva.organizational_units ADD COLUMN parent_id uuid,
      ADD CONSTRAINT organizational_units_parent FOREIGN KEY (institution_id, parent_id)
        REFERENCES auluniva.organizational_units (institution_id, id) ON DELETE RESTRICT,
      ADD CONSTRAINT organizational_units_not_self CHECK (parent_id IS DISTINCT FROM id);
    CREATE INDEX organizational_units_children ON auluniva.organizational_units (institution_id, parent_id, id);
    GRANT UPDATE (parent_id) ON auluniva.organizational_units TO auluniva_app;

    CREATE FUNCTION auluniva.check_organization_parent() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      -- Serializar cambios de estructura, incluso con acceso SQL directo del rol de API.
      PERFORM pg_advisory_xact_lock(hashtextextended(NEW.institution_id::text, 1791673200));
      IF NEW.parent_id IS NOT NULL AND EXISTS (
        WITH RECURSIVE ancestors AS (
          SELECT id, parent_id FROM auluniva.organizational_units
            WHERE institution_id = NEW.institution_id AND id = NEW.parent_id
          UNION
          SELECT p.id, p.parent_id FROM auluniva.organizational_units p
            JOIN ancestors a ON p.id = a.parent_id WHERE p.institution_id = NEW.institution_id
        ) SELECT 1 FROM ancestors WHERE id = NEW.id OR parent_id = NEW.id
      ) THEN
        RAISE EXCEPTION 'organization cycle' USING ERRCODE = '23514', CONSTRAINT = 'organization_parent_cycle';
      END IF;
      RETURN NEW;
    END $$;
    REVOKE ALL ON FUNCTION auluniva.check_organization_parent() FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION auluniva.check_organization_parent() TO auluniva_app;
    CREATE TRIGGER organizational_units_parent_check BEFORE INSERT OR UPDATE OF parent_id
      ON auluniva.organizational_units FOR EACH ROW EXECUTE FUNCTION auluniva.check_organization_parent();
  `);
}
export function down() {
  throw new Error('La estructura y su historial requieren una reversión planificada.');
}
