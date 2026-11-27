export function up(pgm) {
  pgm.sql(`
 ALTER TABLE auluniva.teaching_grants DROP CONSTRAINT teaching_grants_capabilities_check;
 ALTER TABLE auluniva.teaching_grants ADD CONSTRAINT teaching_grants_capabilities_check CHECK(capabilities <@ ARRAY['course:read','course:update','announcement:manage','assignment:manage','course:structure']::text[] AND 'course:read'=ANY(capabilities) AND cardinality(capabilities) BETWEEN 1 AND 5);
 CREATE TABLE auluniva.course_layouts (
  institution_id uuid NOT NULL, course_id uuid NOT NULL, document jsonb NOT NULL CHECK(jsonb_typeof(document)='object' AND document->>'schemaVersion'='1' AND jsonb_typeof(document->'blocks')='array' AND jsonb_array_length(document->'blocks')=4 AND document->>'unitView' IN ('list','cards')),
  version integer NOT NULL DEFAULT 1 CHECK(version>0), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(institution_id,course_id),
  FOREIGN KEY(institution_id,course_id) REFERENCES auluniva.courses(institution_id,id) ON DELETE RESTRICT
 );
 CREATE TABLE auluniva.course_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, course_id uuid NOT NULL,
  title text NOT NULL CHECK(char_length(title) BETWEEN 2 AND 160), content text NOT NULL CHECK(char_length(content) BETWEEN 1 AND 8000),
  state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','published','archived')), position integer NOT NULL CHECK(position>0),
  version integer NOT NULL DEFAULT 1 CHECK(version>0), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(institution_id,course_id,id), UNIQUE(institution_id,course_id,position) DEFERRABLE INITIALLY DEFERRED,
  FOREIGN KEY(institution_id,course_id) REFERENCES auluniva.courses(institution_id,id) ON DELETE RESTRICT
 );
 CREATE TABLE auluniva.course_structure_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), institution_id uuid NOT NULL, course_id uuid NOT NULL, unit_id uuid,
  actor_user_id uuid NOT NULL, action text NOT NULL CHECK(action IN ('layout.updated','unit.created','unit.updated','unit.moved')),
  changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), occurred_at timestamptz NOT NULL DEFAULT now(),
  CHECK((unit_id IS NULL)=(action='layout.updated')),
  FOREIGN KEY(institution_id,course_id) REFERENCES auluniva.courses(institution_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(institution_id,course_id,unit_id) REFERENCES auluniva.course_units(institution_id,course_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(institution_id,actor_user_id) REFERENCES auluniva.institution_memberships(institution_id,user_id) ON DELETE RESTRICT
 );
 GRANT SELECT,INSERT ON auluniva.course_layouts,auluniva.course_units TO auluniva_app;
 GRANT UPDATE(document,version,updated_at) ON auluniva.course_layouts TO auluniva_app;
 GRANT UPDATE(title,content,state,position,version,updated_at) ON auluniva.course_units TO auluniva_app;
 GRANT INSERT ON auluniva.course_structure_events TO auluniva_app;
`);
}
export function down() {
  throw new Error('La estructura requiere una reversión planificada sin borrar contenido.');
}
