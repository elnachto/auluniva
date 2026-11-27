import { password } from './harness.mjs';

export const holder = [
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

export async function createCast(h) {
  const course = async (code) =>
    (
      await h.json(
        await h.req('courses', 'POST', { name: 'Curso ' + code, code, description: '' }),
        201,
      )
    ).course;
  const main = await course('integ-main');
  const other = await course('integ-other');

  const teacher = async (name, email, courseId, capabilities) => {
    const invited = await h.json(await h.req('teaching/directory', 'POST', { name, email }), 201);
    await h.json(
      await h.req('teaching/activate', 'POST', { token: invited.invitation.token, password }, ''),
      200,
    );
    await h.json(
      await h.req('teaching/grants', 'POST', {
        accountId: invited.account.id,
        courseId,
        capabilities,
      }),
      201,
    );
    return h.login(email);
  };

  const invited = await h.json(
    await h.req('students/accounts/batch', 'POST', {
      rows: [
        { name: 'Ana Integración', email: 'ana@example.test' },
        { name: 'Beto Integración', email: 'beto@example.test' },
        { name: 'Carla Integración', email: 'carla@example.test' },
      ],
      dryRun: false,
    }),
    200,
  );
  const students = {};
  for (const [key, row] of ['ana', 'beto', 'carla'].map((k, i) => [k, invited.results[i]])) {
    await h.json(
      await h.req('students/activate', 'POST', { token: row.invitation.token, password }, ''),
      200,
    );
    students[key] = { account: row.account, cookie: await h.login(row.account.email) };
  }
  const enroll = async (courseId, keys) =>
    h.json(
      await h.req('students/enrollments/batch', 'POST', {
        courseId,
        accountIds: keys.map((k) => students[k].account.id),
        dryRun: false,
      }),
      200,
    );
  await enroll(main.id, ['ana', 'beto']);
  await enroll(other.id, ['carla']);

  return {
    course: main,
    other,
    ana: students.ana.cookie,
    beto: students.beto.cookie,
    carla: students.carla.cookie,
    teacher: await teacher('Docente Titular', 'titular@example.test', main.id, holder),
    reader: await teacher('Docente Lectura', 'lectura@example.test', main.id, ['course:read']),
    outsider: await teacher('Docente Ajeno', 'ajeno@example.test', other.id, holder),
  };
}
