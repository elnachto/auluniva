export function up(pgm) {
  pgm.sql(String.raw`
    ALTER TABLE auluniva.teaching_grants DROP CONSTRAINT teaching_grants_capabilities_check;
    ALTER TABLE auluniva.teaching_grants ADD CONSTRAINT teaching_grants_capabilities_check CHECK (
      capabilities <@ ARRAY[
        'course:read','course:update','announcement:manage','assignment:manage',
        'course:structure','submission:review','submission:feedback','submission:grade',
        'quiz:manage','quiz:grade'
      ]::text[]
      AND 'course:read'=ANY(capabilities) AND cardinality(capabilities) BETWEEN 1 AND 10
      AND (NOT (capabilities && ARRAY['submission:feedback','submission:grade']::text[]) OR 'submission:review'=ANY(capabilities))
    );

    CREATE TABLE auluniva.course_quiz_questions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      kind text NOT NULL CHECK (kind IN ('single_choice','multiple_choice','true_false','short_answer','numeric','essay')),
      prompt text NOT NULL CHECK (char_length(prompt) BETWEEN 1 AND 4000 AND prompt ~ '[^[:space:]]'),
      points_units integer NOT NULL CHECK (points_units BETWEEN 100 AND 10000),
      options_json jsonb NOT NULL DEFAULT '[]'::jsonb,
      answer_key_json jsonb NOT NULL DEFAULT '{}'::jsonb,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_by uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      UNIQUE (institution_id, course_id, id),
      FOREIGN KEY (institution_id, course_id) REFERENCES auluniva.courses(institution_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, created_by) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE TABLE auluniva.course_quizzes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      unit_id uuid,
      title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200 AND title ~ '[^[:space:]]'),
      instructions text NOT NULL DEFAULT '' CHECK (char_length(instructions) <= 4000),
      state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','published')),
      open_at timestamptz,
      close_at timestamptz,
      time_zone text,
      time_limit_minutes integer CHECK (time_limit_minutes IS NULL OR time_limit_minutes BETWEEN 1 AND 600),
      max_attempts integer NOT NULL DEFAULT 1 CHECK (max_attempts BETWEEN 1 AND 20),
      grading_policy text NOT NULL DEFAULT 'best' CHECK (grading_policy IN ('best','latest','average')),
      shuffle_questions boolean NOT NULL DEFAULT false,
      shuffle_options boolean NOT NULL DEFAULT false,
      results_policy text NOT NULL DEFAULT 'immediate' CHECK (results_policy IN ('immediate','after_close','score_only','never')),
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_by uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      UNIQUE (institution_id, course_id, id),
      CHECK (open_at IS NULL OR close_at IS NULL OR close_at > open_at),
      FOREIGN KEY (institution_id, course_id) REFERENCES auluniva.courses(institution_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, course_id, unit_id) REFERENCES auluniva.course_units(institution_id, course_id, id) ON DELETE SET NULL,
      FOREIGN KEY (institution_id, created_by) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE TABLE auluniva.course_quiz_items (
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      quiz_id uuid NOT NULL,
      question_id uuid NOT NULL,
      position integer NOT NULL CHECK (position > 0),
      points_units integer NOT NULL CHECK (points_units BETWEEN 100 AND 10000),
      PRIMARY KEY (institution_id, course_id, quiz_id, question_id),
      UNIQUE (institution_id, course_id, quiz_id, position),
      FOREIGN KEY (institution_id, course_id, quiz_id) REFERENCES auluniva.course_quizzes(institution_id, course_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, course_id, question_id) REFERENCES auluniva.course_quiz_questions(institution_id, course_id, id) ON DELETE RESTRICT
    );

    CREATE TABLE auluniva.quiz_attempts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      quiz_id uuid NOT NULL,
      account_id uuid NOT NULL,
      attempt_number integer NOT NULL CHECK (attempt_number > 0),
      state text NOT NULL DEFAULT 'in_progress' CHECK (state IN ('in_progress','submitted','expired')),
      started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      deadline_at timestamptz,
      submitted_at timestamptz,
      question_order_json jsonb NOT NULL DEFAULT '[]'::jsonb,
      option_orders_json jsonb NOT NULL DEFAULT '{}'::jsonb,
      auto_score_units integer NOT NULL DEFAULT 0 CHECK (auto_score_units >= 0),
      manual_score_units integer NOT NULL DEFAULT 0 CHECK (manual_score_units >= 0),
      total_score_units integer NOT NULL DEFAULT 0 CHECK (total_score_units >= 0),
      max_score_units integer NOT NULL DEFAULT 0 CHECK (max_score_units >= 0),
      needs_manual_grading boolean NOT NULL DEFAULT false,
      graded_at timestamptz,
      UNIQUE (institution_id, course_id, quiz_id, id),
      UNIQUE (institution_id, course_id, quiz_id, account_id, attempt_number),
      FOREIGN KEY (institution_id, course_id, quiz_id) REFERENCES auluniva.course_quizzes(institution_id, course_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, account_id) REFERENCES auluniva.student_accounts(institution_id, id) ON DELETE RESTRICT
    );

    CREATE TABLE auluniva.quiz_attempt_answers (
      institution_id uuid NOT NULL,
      course_id uuid NOT NULL,
      quiz_id uuid NOT NULL,
      attempt_id uuid NOT NULL,
      question_id uuid NOT NULL,
      response_json jsonb NOT NULL DEFAULT '{}'::jsonb,
      awarded_units integer CHECK (awarded_units IS NULL OR awarded_units >= 0),
      is_correct boolean,
      feedback text NOT NULL DEFAULT '' CHECK (char_length(feedback) <= 2000),
      graded_by uuid,
      graded_at timestamptz,
      saved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      PRIMARY KEY (institution_id, course_id, quiz_id, attempt_id, question_id),
      FOREIGN KEY (institution_id, course_id, quiz_id, attempt_id) REFERENCES auluniva.quiz_attempts(institution_id, course_id, quiz_id, id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id, course_id, question_id) REFERENCES auluniva.course_quiz_questions(institution_id, course_id, id) ON DELETE RESTRICT,
      FOREIGN KEY (institution_id, graded_by) REFERENCES auluniva.institution_memberships(institution_id, user_id) ON DELETE RESTRICT
    );

    CREATE INDEX idx_course_quizzes_course ON auluniva.course_quizzes (institution_id, course_id, state, close_at);
    CREATE INDEX idx_quiz_attempts_student ON auluniva.quiz_attempts (institution_id, course_id, quiz_id, account_id);

    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.course_quiz_questions TO auluniva_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.course_quizzes TO auluniva_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON auluniva.course_quiz_items TO auluniva_app;
    GRANT SELECT, INSERT, UPDATE ON auluniva.quiz_attempts TO auluniva_app;
    GRANT SELECT, INSERT, UPDATE ON auluniva.quiz_attempt_answers TO auluniva_app;
  `);
}

export function down() {
  throw new Error('La reversión de cuestionarios requiere conservar el historial de intentos.');
}
