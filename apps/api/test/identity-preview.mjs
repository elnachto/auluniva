// Solo revisión local: crea una base temporal y la elimina al detener este proceso.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes } from 'node:crypto';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`;
const setupKey = randomBytes(32).toString('base64url');
const webOriginArgument = process.argv.find((value) => value.startsWith('--web-origin='));
const previewWeb = new URL(
  webOriginArgument?.slice('--web-origin='.length) ??
    (process.argv.includes('--localhost') ? 'http://localhost:3000' : 'http://127.0.0.1:3000'),
);
if (
  previewWeb.protocol !== 'http:' ||
  !['localhost', '127.0.0.1'].includes(previewWeb.hostname) ||
  previewWeb.username ||
  previewWeb.password ||
  previewWeb.pathname !== '/' ||
  previewWeb.search ||
  previewWeb.hash
) {
  throw new Error('La revisión aislada necesita un origen HTTP local.');
}
const ownerUrl = new URL(parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL);
const runtimeUrl = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
const maintenance = new Client({ connectionString: ownerUrl.href });
let app,
  created = false,
  closing = false;

async function stop(exitCode = 0) {
  if (closing) return;
  closing = true;
  await app?.close();
  if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
    await maintenance.query(`DROP DATABASE "${databaseName}"`);
  await maintenance.end();
  console.log('Vista aislada detenida; base temporal eliminada.');
  process.exit(exitCode);
}

try {
  await maintenance.connect();
  assert.match(databaseName, /^auluniva_test_[a-f0-9]{12}$/);
  assert.notEqual(ownerUrl.pathname, '/' + databaseName);
  await maintenance.query(`CREATE DATABASE "${databaseName}"`);
  created = true;
  ownerUrl.pathname = runtimeUrl.pathname = '/' + databaseName;
  await migrate(ownerUrl.href);
  process.env.DATABASE_URL = runtimeUrl.href;
  process.env.SETUP_TOKEN = setupKey;
  // Host distinto para no reemplazar la cookie real de 127.0.0.1 al probar.
  process.env.WEB_ORIGIN = previewWeb.origin;
  process.env.NODE_ENV = 'test';
  const { AppModule } = await import('../dist/app.module.js');
  app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix('api/v1');
  await app.listen(3009, '127.0.0.1');
  const { InstallationService } =
    await import('../dist/modules/installation/installation.service.js');
  const { IdentityService } = await import('../dist/modules/identity/identity.service.js');
  await app
    .get(InstallationService)
    .initialize({ name: 'Institución de prueba aislada', code: 'revision-aislada' });
  if (!process.argv.includes('--empty')) {
    await app
      .get(IdentityService)
      .createAdministrator(
        {
          name: 'Ana de prueba',
          email: 'revision@example.test',
          password: 'Un espacio abierto para aprender 2026!',
        },
        'preview',
      );
  }
  if (
    process.argv.includes('--responsibilities') ||
    process.argv.includes('--teachers') ||
    process.argv.includes('--subjects') ||
    process.argv.includes('--academics')
  ) {
    const identity = app.get(IdentityService);
    const token = await identity.login(
      { email: 'revision@example.test', password: 'Un espacio abierto para aprender 2026!' },
      'preview',
      null,
    );
    const { OrganizationService } =
      await import('../dist/modules/organization/organization.service.js');
    const { ResponsibilitiesService } =
      await import('../dist/modules/responsibilities/responsibilities.service.js');
    const organization = app.get(OrganizationService);
    const responsibilities = app.get(ResponsibilitiesService);
    const first = (
      await organization.create(token, {
        name: 'Academic affairs',
        code: 'academic-affairs',
        kind: 'Department',
      })
    ).unit;
    await organization.create(token, {
      name: 'Teaching team',
      code: 'teaching-team',
      kind: 'Team',
      parentId: first.id,
    });
    await organization.create(token, {
      name: 'Independent area',
      code: 'independent',
      kind: 'Department',
    });
    const capabilities = ['organization:read', 'organization:update', 'organization:create'];
    if (process.argv.includes('--teachers')) capabilities.push('teacher:read', 'teacher:manage');
    const invitation = await responsibilities.invite(token, {
      name: 'Sam de prueba',
      email: 'responsable@example.test',
      unitId: first.id,
      title: 'Academic director',
      capabilities,
      includeDescendants: true,
    });
    await responsibilities.activate(
      invitation.invitation.token,
      'Una cuenta responsable de prueba 2026!',
      'preview-staff',
    );
    if (process.argv.includes('--teachers')) {
      const { TeachersService } = await import('../dist/modules/teachers/teachers.service.js');
      await app
        .get(TeachersService)
        .create(token, {
          unitId: first.id,
          name: 'Alex de prueba',
          email: 'alex@example.test',
          category: 'Visiting',
        });
    }
    console.log(
      'Responsable temporal: responsable@example.test / Una cuenta responsable de prueba 2026!',
    );
  }
  if (process.argv.includes('--subjects') || process.argv.includes('--academics')) {
    const token = await app
      .get(IdentityService)
      .login(
        { email: 'revision@example.test', password: 'Un espacio abierto para aprender 2026!' },
        'preview',
        null,
      );
    const { SubjectsService } = await import('../dist/modules/subjects/subjects.service.js');
    const subject = (
      await app
        .get(SubjectsService)
        .create(token, {
          name: 'Creative thinking',
          code: 'creative-101',
          description: 'Explore ideas, research and collaborative practice.',
        })
    ).subject;
    if (process.argv.includes('--academics')) {
      const { AcademicsService } = await import('../dist/modules/academics/academics.service.js');
      const { CoursesService } = await import('../dist/modules/courses/courses.service.js');
      const academics = app.get(AcademicsService);
      const period = (
        await academics.createPeriod(token, {
          name: 'Learning term 2027',
          code: 'term-2027',
          startsOn: '2027-01-15',
          endsOn: '2027-06-30',
        })
      ).period;
      const course = (
        await app
          .get(CoursesService)
          .create(token, {
            name: 'Ideas in practice',
            code: 'ideas-2027',
            description: 'Research, discussion and creative practice.',
          })
      ).course;
      await academics.createGroup(token, {
        name: 'Morning group',
        code: 'morning-2027',
        subjectId: subject.id,
        periodId: period.id,
        courseId: course.id,
      });
    }
  }

  if (process.argv.includes('--teaching')) {
    const identity = app.get(IdentityService),
      token = await identity.login(
        { email: 'revision@example.test', password: 'Un espacio abierto para aprender 2026!' },
        'preview',
        null,
      );
    const { OrganizationService } =
      await import('../dist/modules/organization/organization.service.js');
    const { TeachersService } = await import('../dist/modules/teachers/teachers.service.js');
    const { CoursesService } = await import('../dist/modules/courses/courses.service.js');
    const { TeachingService } = await import('../dist/modules/teaching/teaching.service.js');
    const unit = (
      await app
        .get(OrganizationService)
        .create(token, { name: 'Learning team', code: 'learning', kind: 'Area' })
    ).unit;
    const teaching = app.get(TeachingService);
    const course = (
      await app
        .get(CoursesService)
        .create(token, {
          name: 'Ideas in practice',
          code: 'ideas-2027',
          description: 'Research, discussion and creative practice.',
        })
    ).course;
    await app
      .get(CoursesService)
      .create(token, {
        name: 'Private planning',
        code: 'planning-private',
        description: 'Not assigned to teaching accounts.',
      });
    for (const [name, email, capabilities] of [
      ['Alex de prueba', 'docente@example.test', ['course:read', 'course:update']],
      ['Sam de prueba', 'lectura@example.test', ['course:read']],
    ]) {
      if (process.argv.includes('--announcements') && email === 'docente@example.test')
        capabilities.push('announcement:manage');
      if (process.argv.includes('--assignments') && email === 'docente@example.test')
        capabilities.push('assignment:manage');
      if (process.argv.includes('--structure') && email === 'docente@example.test')
        capabilities.push('course:structure');
      const teacher = (
        await app
          .get(TeachersService)
          .create(token, { unitId: unit.id, name, email: null, category: 'Visiting' })
      ).teacher;
      const invitation = await teaching.invite(token, { teacherId: teacher.id, email });
      await teaching.activate(
        invitation.invitation.token,
        'Una cuenta docente de prueba 2026!',
        'preview-' + email,
      );
      await teaching.createGrant(token, {
        accountId: invitation.account.id,
        courseId: course.id,
        capabilities,
      });
    }
    if (process.argv.includes('--announcements')) {
      const { AnnouncementsService } =
        await import('../dist/modules/announcements/announcements.service.js');
      const announcements = app.get(AnnouncementsService);
      await announcements.create(token, course.id, {
        title: 'Un curso para explorar',
        body: 'Aquí compartiremos preguntas, recursos e ideas. Empezamos con una conversación: ¿qué te gustaría investigar?',
      });
      const archived = (
        await announcements.create(token, course.id, {
          title: 'Una propuesta anterior',
          body: 'Este mensaje está archivado y no debe aparecer en la vista de lectura.',
        })
      ).announcement;
      await announcements.update(token, course.id, archived.id, {
        title: archived.title,
        body: archived.body,
        active: false,
        version: archived.version,
      });
    }
    if (process.argv.includes('--assignments')) {
      const { AssignmentsService } =
        await import('../dist/modules/assignments/assignments.service.js');
      const assignments = app.get(AssignmentsService);
      await assignments.create(token, course.id, {
        title: 'Observa, conecta, comparte',
        instructions:
          'Elige una pregunta de tu entorno.\nExplica qué te interesa y cómo empezarías a investigarla.',
        dueDate: '2026-11-20',
        state: 'published',
      });
      await assignments.create(token, course.id, {
        title: 'Una idea por preparar',
        instructions: 'Esta propuesta sigue en borrador y no debe aparecer en la vista de lectura.',
        dueDate: null,
        state: 'draft',
      });
      const archived = (
        await assignments.create(token, course.id, {
          title: 'Una actividad anterior',
          instructions: 'Esta tarea archivada solo se ve al gestionar el curso.',
          dueDate: null,
          state: 'draft',
        })
      ).assignment;
      await assignments.update(token, course.id, archived.id, {
        title: archived.title,
        instructions: archived.instructions,
        dueDate: null,
        state: 'archived',
        version: archived.version,
      });
    }
    await app
      .get(TeachersService)
      .create(token, {
        unitId: unit.id,
        name: 'Robin de prueba',
        email: null,
        category: 'Full time',
      });
    console.log('Docente temporal: docente@example.test / Una cuenta docente de prueba 2026!');
    console.log('Lectura temporal: lectura@example.test / Una cuenta docente de prueba 2026!');
  }
  if (process.argv.includes('--students')) {
    const token = await app
      .get(IdentityService)
      .login(
        { email: 'revision@example.test', password: 'Un espacio abierto para aprender 2026!' },
        'preview-students',
        null,
      );
    const { StudentsService } = await import('../dist/modules/students/students.service.js');
    const { CoursesService } = await import('../dist/modules/courses/courses.service.js');
    const { AnnouncementsService } =
      await import('../dist/modules/announcements/announcements.service.js');
    const { AssignmentsService } =
      await import('../dist/modules/assignments/assignments.service.js');
    const students = app.get(StudentsService),
      courses = app.get(CoursesService),
      assignments = app.get(AssignmentsService);
    const course = (
      await courses.create(token, {
        name: 'Ideas que conectan',
        code: 'learning-students',
        description: 'Un espacio para explorar preguntas, compartir ideas y aprender.',
      })
    ).course;
    let linkedUnit = null,
      hiddenUnit = null;
    if (process.argv.includes('--structure')) {
      const { CourseStructureService } =
        await import('../dist/modules/course-structure/course-structure.service.js');
      const structure = app.get(CourseStructureService);
      linkedUnit = (
        await structure.createUnit(token, course.id, {
          title: 'Preguntas que abren caminos',
          content:
            'Empieza observando algo que quieras comprender mejor.\nComparte una pregunta y explica por qué te interesa.',
          state: 'published',
        })
      ).unit;
      await structure.createUnit(token, course.id, {
        title: 'Conectar ideas',
        content:
          'Compara dos perspectivas sobre tu pregunta. Describe qué tienen en común y dónde difieren.',
        state: 'published',
      });
      hiddenUnit = (
        await structure.createUnit(token, course.id, {
          title: 'Una etapa por preparar',
          content: 'Este contenido sigue en borrador y solo se ve al gestionar las unidades.',
          state: 'draft',
        })
      ).unit;
    }
    await courses.create(token, {
      name: 'Planificación privada',
      code: 'private-students',
      description: 'Este curso no está matriculado.',
    });
    for (const [name, email, enrolled] of [
      ['Jamie de prueba', 'estudiante@example.test', true],
      ['Taylor de prueba', 'sin-matricula@example.test', false],
    ]) {
      const invitation = await students.invite(token, { name, email });
      await students.activate(
        invitation.invitation.token,
        'Una cuenta estudiante de prueba 2026!',
        'preview-' + email,
      );
      if (enrolled)
        await students.enroll(token, { accountId: invitation.account.id, courseId: course.id });
    }
    await students.invite(token, { name: 'Robin pendiente', email: 'pendiente@example.test' });
    if (process.argv.includes('--group-members')) {
      const { SubjectsService } = await import('../dist/modules/subjects/subjects.service.js');
      const { AcademicsService } = await import('../dist/modules/academics/academics.service.js');
      const { GroupMembersService } =
        await import('../dist/modules/academics/group-members.service.js');
      const subject = (
        await app
          .get(SubjectsService)
          .create(token, {
            name: 'Exploración creativa',
            code: 'exploration',
            description: 'Preguntas, investigación y colaboración.',
          })
      ).subject;
      const group = (
        await app
          .get(AcademicsService)
          .createGroup(token, {
            name: 'Grupo de la mañana',
            code: 'morning',
            subjectId: subject.id,
            periodId: null,
            courseId: course.id,
          })
      ).group;
      for (const account of (await students.listAccounts(token, { q: '', after: null })).accounts)
        await app.get(GroupMembersService).add(token, group.id, account.id);
    }
    await app
      .get(AnnouncementsService)
      .create(token, course.id, {
        title: 'Empezamos con una pregunta',
        body: '¿Qué te gustaría comprender mejor? Este curso empieza con tu curiosidad.',
      });
    const responseTask = (
      await assignments.create(token, course.id, {
        title: 'Observa, conecta, comparte',
        instructions:
          'Elige una pregunta de tu entorno.\nExplica qué te interesa y cómo empezarías a investigarla.',
        dueDate: '2026-11-20',
        state: 'published',
        unitId: process.argv.includes('--linked-tasks') ? (linkedUnit?.id ?? null) : null,
      })
    ).assignment;
    if (process.argv.includes('--grades')) {
      const { SubmissionsService } =
        await import('../dist/modules/assignments/submissions.service.js');
      const studentToken = await app
        .get(IdentityService)
        .login(
          { email: 'estudiante@example.test', password: 'Una cuenta estudiante de prueba 2026!' },
          'preview-grade',
          null,
        );
      const submissions = app.get(SubmissionsService);
      const draft = (
        await submissions.save(studentToken, course.id, responseTask.id, {
          version: 0,
          assignmentVersion: responseTask.version,
          body: 'Observé cómo cambia la participación cuando el grupo tiene tiempo para escribir sus ideas antes de conversar.',
        })
      ).submission;
      await submissions.send(studentToken, course.id, responseTask.id, {
        version: draft.version,
        assignmentVersion: responseTask.version,
      });
    }
    if (process.argv.includes('--schedules')) {
      const { DatabaseService } =
        await import('../dist/infrastructure/database/database.service.js');
      const { calendarDay } = await import('@auluniva/scheduling');
      const now = (
        await app.get(DatabaseService).query("SELECT date_trunc('second',clock_timestamp()) AS at")
      ).rows[0].at.getTime();
      for (const [title, due, cutoff] of [
        ['Una pregunta para mañana', 86400, 172800],
        ['Conecta dos perspectivas', -3600, 86400],
        ['Una conversación terminada', -7200, -3600],
      ]) {
        const schedule = {
          timeZone: 'America/New_York',
          dueAt: new Date(now + due * 1000).toISOString(),
          cutoffAt: new Date(now + cutoff * 1000).toISOString(),
        };
        await assignments.create(token, course.id, {
          title,
          instructions:
            'Compara dos ideas que hayas encontrado. Explica qué relación tienen y qué nueva pregunta te sugieren.',
          state: 'published',
          dueDate: calendarDay(schedule.dueAt, schedule.timeZone),
          schedule,
        });
      }
    }
    if (process.argv.includes('--response-closed')) {
      const { SubmissionsService } =
        await import('../dist/modules/assignments/submissions.service.js');
      const studentToken = await app
        .get(IdentityService)
        .login(
          { email: 'estudiante@example.test', password: 'Una cuenta estudiante de prueba 2026!' },
          'preview-closed-response',
          null,
        );
      await app
        .get(SubmissionsService)
        .save(studentToken, course.id, responseTask.id, {
          version: 0,
          assignmentVersion: responseTask.version,
          body: 'Mi pregunta es cómo cambia la participación al trabajar en grupos pequeños.\nEste borrador ficticio quedó guardado antes del cierre.',
        });
      await assignments.update(token, course.id, responseTask.id, {
        title: responseTask.title,
        instructions: responseTask.instructions,
        dueDate: responseTask.dueDate,
        state: responseTask.state,
        version: responseTask.version,
        acceptingResponses: false,
      });
    }

    if (process.argv.includes('--linked-tasks'))
      await assignments.create(token, course.id, {
        title: 'Tarea en una unidad privada',
        instructions: 'Publicada, pero la unidad sigue en borrador. No debe llegar al estudiante.',
        dueDate: null,
        state: 'published',
        unitId: hiddenUnit?.id ?? null,
      });
    await assignments.create(token, course.id, {
      title: 'Una propuesta privada',
      instructions: 'Borrador que no debe llegar al estudiante.',
      dueDate: null,
      state: 'draft',
    });
    if (process.argv.includes('--submissions')) {
      const { OrganizationService } =
        await import('../dist/modules/organization/organization.service.js');
      const { TeachersService } = await import('../dist/modules/teachers/teachers.service.js');
      const { TeachingService } = await import('../dist/modules/teaching/teaching.service.js');
      const team = (
        await app
          .get(OrganizationService)
          .create(token, { name: 'Equipo de revisión', code: 'review-team', kind: 'Team' })
      ).unit;
      const record = (
        await app
          .get(TeachersService)
          .create(token, {
            name: 'Morgan de prueba',
            unitId: team.id,
            email: null,
            category: 'Tutor',
          })
      ).teacher;
      const teaching = app.get(TeachingService),
        invitation = await teaching.invite(token, {
          teacherId: record.id,
          email: 'revisor@example.test',
        });
      await teaching.activate(
        invitation.invitation.token,
        'Una cuenta docente de prueba 2026!',
        'preview-reviewer',
      );
      await teaching.createGrant(token, {
        accountId: invitation.account.id,
        courseId: course.id,
        capabilities: [
          'course:read',
          'submission:review',
          ...(process.argv.includes('--feedback') ? ['submission:feedback'] : []),
          ...(process.argv.includes('--grades') ? ['submission:grade'] : []),
        ],
      });
      console.log('Revisor temporal: revisor@example.test / Una cuenta docente de prueba 2026!');
    }
    console.log(
      'Estudiante temporal: estudiante@example.test / Una cuenta estudiante de prueba 2026!',
    );
    console.log(
      'Sin matrícula temporal: sin-matricula@example.test / Una cuenta estudiante de prueba 2026!',
    );
    console.log('Curso de revisión estudiantil: ' + course.id);
  }
  console.log('API temporal: http://127.0.0.1:3009');
  console.log(`Web de revisión: ${process.env.WEB_ORIGIN}`);
  console.log('Cuenta temporal: revision@example.test / Un espacio abierto para aprender 2026!');
  console.log(`Clave temporal para revisión con --empty: ${setupKey}`);
  console.log('Escribe terminar y Enter, o pulsa Ctrl+C, para cerrar y limpiar.');
  process.stdin.resume();
  process.stdin.once('data', () => {
    void stop();
  });
  process.on('SIGINT', () => {
    void stop();
  });
  process.on('SIGTERM', () => {
    void stop();
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : 'No se pudo iniciar la vista aislada.');
  await stop(1);
}
