import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Client } from 'pg';
import { hashPassword } from '../dist/modules/identity/identity.security.js';
import { scoreQuestion } from '../dist/modules/quizzes/quiz-scoring.js';

const ROOT_DIR = fileURLToPath(new URL('../../..', import.meta.url));
const ENV_PATH = fileURLToPath(new URL('../.env.migration', import.meta.url));
const PLAN_PATH = fileURLToPath(new URL('../../../ucb-planes-2026.json', import.meta.url));

const plan = JSON.parse(readFileSync(PLAN_PATH, 'utf8'));
const sisCareer = plan.carreras.find((c) => c.carrera === 'Ingeniería de Sistemas');
if (!sisCareer) {
  console.error('No se encontró Ingeniería de Sistemas en ucb-planes-2026.json.');
  process.exit(1);
}

const TARGET_CODES = ['SIS-112', 'SIS-211', 'SIS-122'];
const selectedCourses = TARGET_CODES.map((code) => {
  const found = sisCareer.courses.find((c) => c.codigo === code);
  if (!found) throw new Error(`Materia ${code} no encontrada en ucb-planes-2026.json.`);
  return found;
});

const ALL_TEACHER_CAPS = [
  'course:read',
  'course:update',
  'announcement:manage',
  'assignment:manage',
  'course:structure',
  'submission:review',
  'submission:feedback',
  'submission:grade',
  'quiz:manage',
  'quiz:grade',
];

const DEMO_STUDENTS = [
  { name: 'Ana Quispe', email: 'ana.quispe@demo.auluniva.test' },
  { name: 'Mateo Vargas', email: 'mateo.vargas@demo.auluniva.test' },
  { name: 'Sofía Rojas', email: 'sofia.rojas@demo.auluniva.test' },
  { name: 'Diego Mamani', email: 'diego.mamani@demo.auluniva.test' },
  { name: 'Valeria Chávez', email: 'valeria.chavez@demo.auluniva.test' },
  { name: 'Lucas Flores', email: 'lucas.flores@demo.auluniva.test' },
];

const TZ = 'America/La_Paz';

function isoDaysFromNow(days, hourUtc = 23) {
  const d = new Date(Date.now() + days * 86_400_000);
  d.setUTCHours(hourUtc, 59, 0, 0);
  return d.toISOString();
}

function dayString(days) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

async function ensureUser(client, { name, email, passwordHash, restore = false }) {
  const existing = await client.query(
    'SELECT id FROM auluniva.users WHERE lower(email)=lower($1)',
    [email],
  );
  if (existing.rowCount) {
    if (restore)
      await client.query('UPDATE auluniva.users SET name=$1, password_hash=$2 WHERE id=$3', [
        name,
        passwordHash,
        existing.rows[0].id,
      ]);
    return existing.rows[0].id;
  }
  const inserted = await client.query(
    'INSERT INTO auluniva.users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    [name, email, passwordHash],
  );
  return inserted.rows[0].id;
}

async function ensureMembership(client, institutionId, userId, role) {
  await client.query(
    `INSERT INTO auluniva.institution_memberships (institution_id, user_id, role, activated_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (institution_id, user_id) DO NOTHING`,
    [institutionId, userId, role],
  );
}

export async function seedDemo(databaseUrl, { beforeSeed } = {}) {
  const dbName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!dbName.startsWith('auluniva_')) throw new Error('Solo se permiten bases auluniva_*.');
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const actual = await client.query('SELECT current_database() AS name');
    if (actual.rows[0].name !== dbName)
      throw new Error('La base conectada no coincide con la URL.');
    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout = '5s'");
    await client.query('SELECT pg_advisory_xact_lock(1791417600)');
    if (beforeSeed) await beforeSeed(client);

    let institutionId;
    const instRes = await client.query("SELECT id FROM auluniva.institutions WHERE code='demo'");
    if (instRes.rowCount) {
      institutionId = instRes.rows[0].id;
    } else {
      const created = await client.query(
        "INSERT INTO auluniva.institutions (name, code) VALUES ('Institución demo', 'demo') RETURNING id",
      );
      institutionId = created.rows[0].id;
    }

    const adminHash = await hashPassword('AdminDemo2026!Auluniva');
    const teacherHash = await hashPassword('DocenteDemo2026!Auluniva');
    const studentHash = await hashPassword('EstudianteDemo2026!');

    const adminId = await ensureUser(client, {
      name: 'Responsable Demo',
      email: 'admin@demo.auluniva.test',
      passwordHash: adminHash,
      restore: Boolean(beforeSeed),
    });
    await ensureMembership(client, institutionId, adminId, 'administrator');

    await client.query(
      `INSERT INTO auluniva.installation_settings (singleton, institution_id, administrator_user_id)
       VALUES (true, $1, $2)
       ON CONFLICT (singleton) DO UPDATE SET institution_id=EXCLUDED.institution_id, administrator_user_id=EXCLUDED.administrator_user_id`,
      [institutionId, adminId],
    );

    let unitId;
    const orgRes = await client.query(
      "SELECT id FROM auluniva.organizational_units WHERE institution_id=$1 AND code='sis-demo'",
      [institutionId],
    );
    if (orgRes.rowCount) {
      unitId = orgRes.rows[0].id;
    } else {
      const inserted = await client.query(
        `INSERT INTO auluniva.organizational_units (institution_id, name, code, kind)
         VALUES ($1, 'Ingeniería de Sistemas', 'sis-demo', 'Carrera') RETURNING id`,
        [institutionId],
      );
      unitId = inserted.rows[0].id;
    }

    const teacherUserId = await ensureUser(client, {
      name: 'Prof. Carlos Mendoza',
      email: 'docente@demo.auluniva.test',
      passwordHash: teacherHash,
      restore: Boolean(beforeSeed),
    });
    await ensureMembership(client, institutionId, teacherUserId, 'staff');

    let teacherId;
    const tRes = await client.query(
      "SELECT id FROM auluniva.teachers WHERE institution_id=$1 AND lower(email)='docente@demo.auluniva.test'",
      [institutionId],
    );
    if (tRes.rowCount) {
      teacherId = tRes.rows[0].id;
    } else {
      const inserted = await client.query(
        `INSERT INTO auluniva.teachers (institution_id, unit_id, name, email, category, active)
         VALUES ($1, $2, 'Prof. Carlos Mendoza', 'docente@demo.auluniva.test', 'Titular', true) RETURNING id`,
        [institutionId, unitId],
      );
      teacherId = inserted.rows[0].id;
    }

    let teachingAccountId;
    const taRes = await client.query(
      'SELECT id FROM auluniva.teaching_accounts WHERE institution_id=$1 AND teacher_id=$2',
      [institutionId, teacherId],
    );
    if (taRes.rowCount) {
      teachingAccountId = taRes.rows[0].id;
    } else {
      const inserted = await client.query(
        `INSERT INTO auluniva.teaching_accounts (institution_id, teacher_id, user_id, active)
         VALUES ($1, $2, $3, true) RETURNING id`,
        [institutionId, teacherId, teacherUserId],
      );
      teachingAccountId = inserted.rows[0].id;
    }

    const studentRecords = [];
    for (const s of DEMO_STUDENTS) {
      const userId = await ensureUser(client, {
        name: s.name,
        email: s.email,
        passwordHash: studentHash,
        restore: Boolean(beforeSeed),
      });
      await ensureMembership(client, institutionId, userId, 'student');
      let accountId;
      const saRes = await client.query(
        'SELECT id FROM auluniva.student_accounts WHERE institution_id=$1 AND user_id=$2',
        [institutionId, userId],
      );
      if (saRes.rowCount) {
        accountId = saRes.rows[0].id;
      } else {
        const inserted = await client.query(
          `INSERT INTO auluniva.student_accounts (institution_id, user_id, active)
           VALUES ($1, $2, true) RETURNING id`,
          [institutionId, userId],
        );
        accountId = inserted.rows[0].id;
      }
      studentRecords.push({ ...s, userId, accountId });
    }

    const seededCourses = [];
    for (let cIdx = 0; cIdx < selectedCourses.length; cIdx += 1) {
      const spec = selectedCourses[cIdx];
      const courseCode = spec.codigo.toLowerCase();
      let courseId;
      const cRes = await client.query(
        'SELECT id FROM auluniva.courses WHERE institution_id=$1 AND lower(code)=lower($2)',
        [institutionId, courseCode],
      );
      if (cRes.rowCount) {
        courseId = cRes.rows[0].id;
      } else {
        const inserted = await client.query(
          `INSERT INTO auluniva.courses (institution_id, name, code, description)
           VALUES ($1, $2, $3, $4) RETURNING id`,
          [
            institutionId,
            spec.nombre,
            courseCode,
            `Curso oficial de Ingeniería de Sistemas (Semestre ${spec.semestre}, ${spec.codigo}).`,
          ],
        );
        courseId = inserted.rows[0].id;
      }
      seededCourses.push({ id: courseId, code: spec.codigo, name: spec.nombre });

      await client.query(
        `INSERT INTO auluniva.teaching_grants (institution_id, account_id, course_id, capabilities, active)
         VALUES ($1, $2, $3, $4::text[], true)
         ON CONFLICT (institution_id, account_id, course_id) DO UPDATE SET capabilities=EXCLUDED.capabilities, active=true`,
        [institutionId, teachingAccountId, courseId, ALL_TEACHER_CAPS],
      );

      for (const st of studentRecords) {
        await client.query(
          `INSERT INTO auluniva.course_enrollments (institution_id, account_id, course_id, active)
           VALUES ($1, $2, $3, true)
           ON CONFLICT (institution_id, account_id, course_id) DO NOTHING`,
          [institutionId, st.accountId, courseId],
        );
      }

      const unitTitles = [
        `Unidad 1 · Fundamentos de ${spec.nombre}`,
        `Unidad 2 · Práctica guiada y modelado`,
        `Unidad 3 · Proyecto integrador y evaluación`,
      ];
      const unitIds = [];
      for (let uIdx = 0; uIdx < unitTitles.length; uIdx += 1) {
        const uRes = await client.query(
          'SELECT id FROM auluniva.course_units WHERE institution_id=$1 AND course_id=$2 AND position=$3',
          [institutionId, courseId, uIdx + 1],
        );
        if (uRes.rowCount) {
          unitIds.push(uRes.rows[0].id);
        } else {
          const inserted = await client.query(
            `INSERT INTO auluniva.course_units (institution_id, course_id, title, content, state, position)
             VALUES ($1, $2, $3, $4, 'published', $5) RETURNING id`,
            [
              institutionId,
              courseId,
              unitTitles[uIdx],
              `Contenidos base, lecturas y ejercicios aplicados de ${unitTitles[uIdx]}.`,
              uIdx + 1,
            ],
          );
          unitIds.push(inserted.rows[0].id);
        }
      }

      const assignmentSpecs = [
        {
          title: `Laboratorio 0 · Diagnóstico (${spec.codigo})`,
          instructions: 'Resuelve el ejercicio introductorio y documenta los casos borde probados.',
          unitId: unitIds[0],
          dueDate: dayString(-5),
          dueAt: isoDaysFromNow(-5, 20),
          cutoffAt: isoDaysFromNow(-2, 20),
        },
        {
          title: `Práctica 1 · Implementación base (${spec.codigo})`,
          instructions:
            'Implementa la solución modular sin mutar las estructuras de entrada y explica la complejidad.',
          unitId: unitIds[1],
          dueDate: dayString(3 + cIdx),
          dueAt: isoDaysFromNow(3 + cIdx, 23),
          cutoffAt: isoDaysFromNow(5 + cIdx, 23),
        },
        {
          title: `Entrega final · Estudio de caso (${spec.codigo})`,
          instructions: 'Presenta tu arquitectura, decisiones de diseño y pruebas verificables.',
          unitId: unitIds[2],
          dueDate: dayString(14 + cIdx),
          dueAt: isoDaysFromNow(14 + cIdx, 23),
          cutoffAt: isoDaysFromNow(16 + cIdx, 23),
        },
      ];

      const assignmentIds = [];
      for (const aSpec of assignmentSpecs) {
        const aRes = await client.query(
          'SELECT id FROM auluniva.course_assignments WHERE institution_id=$1 AND course_id=$2 AND title=$3',
          [institutionId, courseId, aSpec.title],
        );
        if (aRes.rowCount) {
          assignmentIds.push(aRes.rows[0].id);
        } else {
          const inserted = await client.query(
            `INSERT INTO auluniva.course_assignments (
               institution_id, course_id, unit_id, title, instructions, due_date,
               state, accepting_responses, time_zone, due_at, cutoff_at
             ) VALUES ($1,$2,$3,$4,$5,$6,'published',true,$7,$8,$9) RETURNING id`,
            [
              institutionId,
              courseId,
              aSpec.unitId,
              aSpec.title,
              aSpec.instructions,
              aSpec.dueDate,
              TZ,
              aSpec.dueAt,
              aSpec.cutoffAt,
            ],
          );
          assignmentIds.push(inserted.rows[0].id);
        }
      }

      const pastAssignmentId = assignmentIds[0];
      const submissionPlans = [
        {
          student: studentRecords[0],
          timing: 'on_time',
          score: 9000,
          feedback: 'Excelente claridad en el análisis de casos borde, Ana.',
        },
        {
          student: studentRecords[1],
          timing: 'on_time',
          score: 8200,
          feedback: 'Buena solución; revisa la complejidad auxiliar.',
        },
        {
          student: studentRecords[2],
          timing: 'late',
          score: 7400,
          feedback: 'Entregado con retraso; implementación funcional.',
        },
        { student: studentRecords[3], timing: 'on_time', score: null, feedback: null },
      ];
      for (const sp of submissionPlans) {
        const existingSub = await client.query(
          `SELECT id FROM auluniva.assignment_submissions
           WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND account_id=$4`,
          [institutionId, courseId, pastAssignmentId, sp.student.accountId],
        );
        let subId;
        if (existingSub.rowCount) {
          subId = existingSub.rows[0].id;
        } else {
          const inserted = await client.query(
            `INSERT INTO auluniva.assignment_submissions (
               institution_id, course_id, assignment_id, account_id, user_id, body, state,
               assignment_version, snapshot_title, snapshot_instructions, snapshot_due_date,
               policy, submitted_at, snapshot_time_zone, snapshot_due_at, snapshot_cutoff_at, timing_status
             ) VALUES ($1,$2,$3,$4,$5,$6,'submitted',1,$7,$8,$9,'open',now() - interval '3 days',$10,$11,$12,$13)
             RETURNING id`,
            [
              institutionId,
              courseId,
              pastAssignmentId,
              sp.student.accountId,
              sp.student.userId,
              `Entrega verificable de ${sp.student.name} para ${assignmentSpecs[0].title}.`,
              assignmentSpecs[0].title,
              assignmentSpecs[0].instructions,
              assignmentSpecs[0].dueDate,
              TZ,
              assignmentSpecs[0].dueAt,
              assignmentSpecs[0].cutoffAt,
              sp.timing,
            ],
          );
          subId = inserted.rows[0].id;
        }
        if (sp.score !== null) {
          await client.query(
            `INSERT INTO auluniva.submission_grade_revisions (
               institution_id, course_id, assignment_id, submission_id, version, score_units, reason, author_user_id
             ) VALUES ($1,$2,$3,$4,1,$5,NULL,$6)
             ON CONFLICT (institution_id, course_id, assignment_id, submission_id, version) DO NOTHING`,
            [institutionId, courseId, pastAssignmentId, subId, sp.score, teacherUserId],
          );
        }
        if (sp.feedback) {
          const fbRes = await client.query(
            `SELECT 1 FROM auluniva.submission_feedback
             WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND submission_id=$4`,
            [institutionId, courseId, pastAssignmentId, subId],
          );
          if (!fbRes.rowCount) {
            await client.query(
              `INSERT INTO auluniva.submission_feedback (
                 institution_id, course_id, assignment_id, submission_id, author_user_id, body
               ) VALUES ($1,$2,$3,$4,$5,$6)`,
              [institutionId, courseId, pastAssignmentId, subId, teacherUserId, sp.feedback],
            );
          }
        }
      }

      const quizTitle = `Control 1 · Evaluación integral (${spec.codigo})`;
      let quizId;
      const qRes = await client.query(
        'SELECT id FROM auluniva.course_quizzes WHERE institution_id=$1 AND course_id=$2 AND title=$3',
        [institutionId, courseId, quizTitle],
      );
      if (qRes.rowCount) {
        quizId = qRes.rows[0].id;
      } else {
        const inserted = await client.query(
          `INSERT INTO auluniva.course_quizzes (
             institution_id, course_id, unit_id, title, instructions, state,
             open_at, close_at, time_zone, time_limit_minutes, max_attempts,
             grading_policy, shuffle_questions, shuffle_options, results_policy, created_by
           ) VALUES ($1,$2,$3,$4,$5,'published',$6,$7,$8,20,2,'best',false,false,'immediate',$9)
           RETURNING id`,
          [
            institutionId,
            courseId,
            unitIds[1],
            quizTitle,
            `Responde las 6 preguntas de ${spec.nombre}. El guardado es automático.`,
            isoDaysFromNow(-1, 10),
            isoDaysFromNow(5 + cIdx, 23),
            TZ,
            teacherUserId,
          ],
        );
        quizId = inserted.rows[0].id;
      }

      const questionSpecs = [
        {
          kind: 'single_choice',
          prompt: `En ${spec.nombre}, ¿cuál es la complejidad en el peor caso de una búsqueda binaria en un arreglo ordenado?`,
          pointsUnits: 1500,
          options: [
            { id: 'opt-1', label: 'O(1) — Tiempo constante' },
            { id: 'opt-2', label: 'O(log n) — Tiempo logarítmico' },
            { id: 'opt-3', label: 'O(n) — Tiempo lineal' },
            { id: 'opt-4', label: 'O(n log n) — Tiempo lineal-logarítmico' },
          ],
          answerKey: { optionIds: ['opt-2'] },
        },
        {
          kind: 'multiple_choice',
          prompt: 'Selecciona las propiedades que garantizan una función pura en diseño modular:',
          pointsUnits: 2000,
          options: [
            { id: 'opt-1', label: 'Mismo resultado ante las mismas entradas' },
            { id: 'opt-2', label: 'No produce efectos secundarios externos' },
            { id: 'opt-3', label: 'Modifica variables globales compartidas' },
          ],
          answerKey: { optionIds: ['opt-1', 'opt-2'] },
        },
        {
          kind: 'true_false',
          prompt:
            'Una estructura inmutable evita alias inesperados al compartir referencias entre módulos.',
          pointsUnits: 1500,
          options: [],
          answerKey: { booleanValue: true },
        },
        {
          kind: 'short_answer',
          prompt:
            '¿Qué estructura lineal sigue el principio LIFO (último en entrar, primero en salir)?',
          pointsUnits: 1500,
          options: [],
          answerKey: { acceptedTexts: ['pila', 'stack'] },
        },
        {
          kind: 'numeric',
          prompt:
            '¿Cuántas comparaciones como máximo requiere búsqueda binaria en un arreglo de 16 elementos? (tolerancia ±1)',
          pointsUnits: 1500,
          options: [],
          answerKey: { numericValue: 4, tolerance: 1 },
        },
        {
          kind: 'essay',
          prompt: `Explica con un ejemplo breve cómo diseñarías pruebas de borde para un módulo de ${spec.nombre}.`,
          pointsUnits: 2000,
          options: [],
          answerKey: {},
        },
      ];

      const questionIds = [];
      for (let qIdx = 0; qIdx < questionSpecs.length; qIdx += 1) {
        const qs = questionSpecs[qIdx];
        const existingQ = await client.query(
          'SELECT id FROM auluniva.course_quiz_questions WHERE institution_id=$1 AND course_id=$2 AND prompt=$3',
          [institutionId, courseId, qs.prompt],
        );
        let questionId;
        if (existingQ.rowCount) {
          questionId = existingQ.rows[0].id;
        } else {
          const inserted = await client.query(
            `INSERT INTO auluniva.course_quiz_questions (
               institution_id, course_id, kind, prompt, points_units, options_json, answer_key_json, created_by
             ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8) RETURNING id`,
            [
              institutionId,
              courseId,
              qs.kind,
              qs.prompt,
              qs.pointsUnits,
              JSON.stringify(qs.options),
              JSON.stringify(qs.answerKey),
              teacherUserId,
            ],
          );
          questionId = inserted.rows[0].id;
        }
        questionIds.push({ id: questionId, spec: qs });
        await client.query(
          `INSERT INTO auluniva.course_quiz_items (institution_id, course_id, quiz_id, question_id, position, points_units)
           VALUES ($1,$2,$3,$4,$5,$6)
           ON CONFLICT (institution_id, course_id, quiz_id, question_id) DO NOTHING`,
          [institutionId, courseId, quizId, questionId, qIdx + 1, qs.pointsUnits],
        );
      }

      const attemptPlans = [
        {
          student: studentRecords[1],
          responses: [
            { optionId: 'opt-2' },
            { optionIds: ['opt-1', 'opt-2'] },
            { booleanValue: true },
            { text: 'Pila' },
            { numericValue: 4 },
            {
              text: 'Probaría colecciones vacías, un único elemento y valores límite máximos antes de integrar.',
            },
          ],
        },
        {
          student: studentRecords[2],
          responses: [
            { optionId: 'opt-2' },
            { optionIds: ['opt-1'] },
            { booleanValue: true },
            { text: 'stack' },
            { numericValue: 5 },
            { text: 'Validaría entradas nulas, longitudes extremas y duplicados consecutivos.' },
          ],
        },
        {
          student: studentRecords[3],
          responses: [
            { optionId: 'opt-3' },
            { optionIds: ['opt-1', 'opt-3'] },
            { booleanValue: false },
            { text: 'cola' },
            { numericValue: 8 },
            { text: 'Ejecutaría pruebas unitarias con casos representativos.' },
          ],
        },
      ];

      for (const ap of attemptPlans) {
        const existingAtt = await client.query(
          `SELECT id FROM auluniva.quiz_attempts
           WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND account_id=$4 AND attempt_number=1`,
          [institutionId, courseId, quizId, ap.student.accountId],
        );
        if (existingAtt.rowCount) continue;

        let autoScore = 0;
        let maxScore = 0;
        const scored = questionIds.map((qItem, idx) => {
          maxScore += qItem.spec.pointsUnits;
          const res = scoreQuestion(
            qItem.spec.kind,
            qItem.spec.pointsUnits,
            qItem.spec.answerKey,
            ap.responses[idx],
          );
          if (res.awardedUnits !== null) autoScore += res.awardedUnits;
          return { qItem, response: ap.responses[idx], res };
        });

        const attIns = await client.query(
          `INSERT INTO auluniva.quiz_attempts (
             institution_id, course_id, quiz_id, account_id, attempt_number, state,
             started_at, deadline_at, submitted_at, question_order_json, option_orders_json,
             auto_score_units, manual_score_units, total_score_units, max_score_units, needs_manual_grading
           ) VALUES ($1,$2,$3,$4,1,'submitted',now()-interval '2 hours',now()-interval '100 minutes',now()-interval '108 minutes',$5::jsonb,'{}'::jsonb,$6,0,$6,$7,true)
           RETURNING id`,
          [
            institutionId,
            courseId,
            quizId,
            ap.student.accountId,
            JSON.stringify(questionIds.map((q) => q.id)),
            autoScore,
            maxScore,
          ],
        );
        const attemptId = attIns.rows[0].id;
        for (const item of scored) {
          await client.query(
            `INSERT INTO auluniva.quiz_attempt_answers (
               institution_id, course_id, quiz_id, attempt_id, question_id, response_json, awarded_units, is_correct
             ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)`,
            [
              institutionId,
              courseId,
              quizId,
              attemptId,
              item.qItem.id,
              JSON.stringify(item.response),
              item.res.awardedUnits,
              item.res.isCorrect,
            ],
          );
        }
      }

      const storageRoot = resolve(
        process.env.FILE_STORAGE_DIR || join(ROOT_DIR, 'apps', 'api', 'storage', 'files'),
      );
      const pdfTitle = `Guía de estudio · ${spec.nombre}`;
      const existingPdfMat = await client.query(
        'SELECT id FROM auluniva.course_materials WHERE institution_id=$1 AND course_id=$2 AND title=$3',
        [institutionId, courseId, pdfTitle],
      );
      if (!existingPdfMat.rowCount) {
        const pdfBytes = Buffer.from(
          `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`,
          'utf8',
        );
        const fileId = randomUUID();
        const storageKey = `${institutionId}/${courseId}/${fileId}.pdf`;
        const diskPath = join(storageRoot, storageKey);
        mkdirSync(dirname(diskPath), { recursive: true });
        writeFileSync(diskPath, pdfBytes);
        const sha256 = createHash('sha256').update(pdfBytes).digest('hex');
        await client.query(
          `INSERT INTO auluniva.stored_files (
             id, institution_id, course_id, owner_user_id, purpose, original_name, mime_type, byte_size, sha256, storage_key
           ) VALUES ($1,$2,$3,$4,'material',$5,'application/pdf',$6,$7,$8)`,
          [
            fileId,
            institutionId,
            courseId,
            teacherUserId,
            `guia-${courseCode}.pdf`,
            pdfBytes.length,
            sha256,
            storageKey,
          ],
        );
        await client.query(
          `INSERT INTO auluniva.course_materials (
             institution_id, course_id, unit_id, title, description, kind, file_id, state, position, created_by
           ) VALUES ($1,$2,$3,$4,$5,'file',$6,'published',1,$7)`,
          [
            institutionId,
            courseId,
            unitIds[0],
            pdfTitle,
            `Lectura introductoria y ejercicios resueltos de ${spec.nombre}.`,
            fileId,
            teacherUserId,
          ],
        );
      }

      const linkTitle = `Documentación de referencia (${spec.codigo})`;
      const existingLinkMat = await client.query(
        'SELECT id FROM auluniva.course_materials WHERE institution_id=$1 AND course_id=$2 AND title=$3',
        [institutionId, courseId, linkTitle],
      );
      if (!existingLinkMat.rowCount) {
        await client.query(
          `INSERT INTO auluniva.course_materials (
             institution_id, course_id, unit_id, title, description, kind, external_url, state, position, created_by
           ) VALUES ($1,$2,$3,$4,$5,'link',$6,'published',2,$7)`,
          [
            institutionId,
            courseId,
            unitIds[1],
            linkTitle,
            'Guía interactiva y referencia oficial de estándares.',
            'https://developer.mozilla.org/es/',
            teacherUserId,
          ],
        );
      }

      const existingCats = await client.query(
        'SELECT count(*)::int AS c FROM auluniva.course_grade_categories WHERE institution_id=$1 AND course_id=$2',
        [institutionId, courseId],
      );
      if (existingCats.rows[0].c === 0) {
        await client.query(
          `INSERT INTO auluniva.course_grade_categories (institution_id, course_id, name, source, weight_percent, position)
           VALUES ($1,$2,'Tareas','assignment',60,1), ($1,$2,'Cuestionarios','quiz',40,2)`,
          [institutionId, courseId],
        );
      }

      const anaSub = await client.query(
        `SELECT id, assignment_id
         FROM auluniva.assignment_submissions
         WHERE institution_id=$1 AND course_id=$2 AND user_id=$3 AND state='submitted'
         ORDER BY submitted_at ASC
         LIMIT 1`,
        [institutionId, courseId, studentRecords[0].userId],
      );
      if (anaSub.rowCount) {
        const subRow = anaSub.rows[0];
        const existingAtt = await client.query(
          `SELECT 1 FROM auluniva.submission_attachments
           WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND submission_id=$4`,
          [institutionId, courseId, subRow.assignment_id, subRow.id],
        );
        if (!existingAtt.rowCount) {
          const attBytes = Buffer.from(
            `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`,
            'utf8',
          );
          const attFileId = randomUUID();
          const attKey = `${institutionId}/${courseId}/${attFileId}.pdf`;
          const attDiskPath = join(storageRoot, attKey);
          mkdirSync(dirname(attDiskPath), { recursive: true });
          writeFileSync(attDiskPath, attBytes);
          const attSha = createHash('sha256').update(attBytes).digest('hex');
          await client.query(
            `INSERT INTO auluniva.stored_files (
               id, institution_id, course_id, owner_user_id, purpose, original_name, mime_type, byte_size, sha256, storage_key
             ) VALUES ($1,$2,$3,$4,'submission',$5,'application/pdf',$6,$7,$8)`,
            [
              attFileId,
              institutionId,
              courseId,
              studentRecords[0].userId,
              `entrega-ana-${courseCode}.pdf`,
              attBytes.length,
              attSha,
              attKey,
            ],
          );
          await client.query(
            `INSERT INTO auluniva.submission_attachments (
               institution_id, course_id, assignment_id, submission_id, file_id, position
             ) VALUES ($1,$2,$3,$4,$5,1)
             ON CONFLICT DO NOTHING`,
            [institutionId, courseId, subRow.assignment_id, subRow.id, attFileId],
          );
        }
      }

      const announcementsForumTitle = 'Anuncios del curso';
      let annForumId;
      const existingAnnForum = await client.query(
        'SELECT id FROM auluniva.course_forums WHERE institution_id=$1 AND course_id=$2 AND title=$3',
        [institutionId, courseId, announcementsForumTitle],
      );
      if (existingAnnForum.rowCount) {
        annForumId = existingAnnForum.rows[0].id;
      } else {
        const ins = await client.query(
          `INSERT INTO auluniva.course_forums (institution_id, course_id, title, description, kind, created_by)
           VALUES ($1,$2,$3,'Avisos oficiales del equipo docente. Solo lectura para estudiantes.','announcements',$4)
           RETURNING id`,
          [institutionId, courseId, announcementsForumTitle, teacherUserId],
        );
        annForumId = ins.rows[0].id;
      }

      const welcomeTopicTitle = `Bienvenida y cronograma · ${spec.nombre}`;
      const existingWelcome = await client.query(
        'SELECT id FROM auluniva.forum_topics WHERE institution_id=$1 AND course_id=$2 AND forum_id=$3 AND title=$4',
        [institutionId, courseId, annForumId, welcomeTopicTitle],
      );
      if (!existingWelcome.rowCount) {
        await client.query(
          `INSERT INTO auluniva.forum_topics (institution_id, course_id, forum_id, author_user_id, title, body, pinned)
           VALUES ($1,$2,$3,$4,$5,$6,true)`,
          [
            institutionId,
            courseId,
            annForumId,
            teacherUserId,
            welcomeTopicTitle,
            `Bienvenidos a ${spec.nombre}. Revisen el calendario para las próximas entregas y utilicen el foro de consultas ante cualquier duda.`,
          ],
        );
      }

      const discussionForumTitle = 'Foro de consultas';
      let discForumId;
      const existingDiscForum = await client.query(
        'SELECT id FROM auluniva.course_forums WHERE institution_id=$1 AND course_id=$2 AND title=$3',
        [institutionId, courseId, discussionForumTitle],
      );
      if (existingDiscForum.rowCount) {
        discForumId = existingDiscForum.rows[0].id;
      } else {
        const ins = await client.query(
          `INSERT INTO auluniva.course_forums (institution_id, course_id, title, description, kind, created_by)
           VALUES ($1,$2,$3,'Espacio abierto para resolver dudas sobre ejercicios y proyectos.','discussion',$4)
           RETURNING id`,
          [institutionId, courseId, discussionForumTitle, teacherUserId],
        );
        discForumId = ins.rows[0].id;
      }

      const qaTopicTitle = `Duda sobre casos de prueba en ${spec.nombre}`;
      const existingQa = await client.query(
        'SELECT id FROM auluniva.forum_topics WHERE institution_id=$1 AND course_id=$2 AND forum_id=$3 AND title=$4',
        [institutionId, courseId, discForumId, qaTopicTitle],
      );
      if (!existingQa.rowCount) {
        const qaTopic = await client.query(
          `INSERT INTO auluniva.forum_topics (institution_id, course_id, forum_id, author_user_id, title, body, pinned)
           VALUES ($1,$2,$3,$4,$5,$6,true)
           RETURNING id`,
          [
            institutionId,
            courseId,
            discForumId,
            studentRecords[0].userId,
            qaTopicTitle,
            '¿Debemos incluir casos de borde con entradas vacías en la entrega de esta semana?',
          ],
        );
        const qaTopicId = qaTopic.rows[0].id;
        const teacherPost = await client.query(
          `INSERT INTO auluniva.forum_posts (institution_id, course_id, forum_id, topic_id, author_user_id, body)
           VALUES ($1,$2,$3,$4,$5,$6)
           RETURNING id`,
          [
            institutionId,
            courseId,
            discForumId,
            qaTopicId,
            teacherUserId,
            'Sí, incluye al menos dos casos de borde y explica brevemente el comportamiento esperado.',
          ],
        );
        await client.query(
          `INSERT INTO auluniva.forum_posts (institution_id, course_id, forum_id, topic_id, parent_post_id, author_user_id, body)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [
            institutionId,
            courseId,
            discForumId,
            qaTopicId,
            teacherPost.rows[0].id,
            studentRecords[0].userId,
            'Perfecto, muchas gracias. Los sumo antes de enviar la práctica.',
          ],
        );
      }

      await client.query(
        `INSERT INTO auluniva.notifications (institution_id, user_id, kind, title, body, href, dedupe_key)
         VALUES
           ($1,$2,'grade_published',$3,$4,$5,$6),
           ($1,$2,'forum_reply',$7,$8,$5,$9)
         ON CONFLICT (institution_id, user_id, dedupe_key)
         WHERE dedupe_key IS NOT NULL
         DO NOTHING`,
        [
          institutionId,
          studentRecords[0].userId,
          `Calificación publicada en ${spec.nombre}`,
          'Tu entrega ya tiene nota registrada en el libro de calificaciones.',
          `/aula/cursos/${courseId}`,
          `seed:grade:${courseId}`,
          `Nueva respuesta en: ${qaTopicTitle}`,
          'Sí, incluye al menos dos casos de borde y explica brevemente el comportamiento esperado.',
          `seed:forum:${courseId}`,
        ],
      );
    }

    await client.query('COMMIT');
    console.log(
      `Seed demo aplicado en ${dbName}: 1 institución, 1 admin, 1 docente, ${studentRecords.length} estudiantes, ${seededCourses.length} cursos (${seededCourses.map((c) => c.code).join(', ')}).`,
    );
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (existsSync(ENV_PATH)) process.loadEnvFile(ENV_PATH);
    const databaseUrl = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error('Falta MIGRATION_DATABASE_URL o DATABASE_URL.');
    await seedDemo(databaseUrl);
  } catch {
    console.error(
      'No se pudo sembrar la demo. Comprueba la base auluniva_*, migraciones y permisos.',
    );
    process.exitCode = 1;
  }
}
