import assert from 'node:assert/strict';
import test from 'node:test';
import { validateReset, resetDemo, clearDemo } from '../../apps/api/scripts/reset-demo.mjs';

test('reset exige confirmación exacta y rechaza bases no demo antes de cargar dependencias', async () => {
  for (const args of [[], ['--no'], ['--yes', '--force']])
    assert.throws(
      () => validateReset('postgres://owner:secret@localhost/auluniva_demo', args),
      /Confirmación/,
    );
  for (const name of ['auluniva', 'postgres', 'institucion_real', 'auluniva_', '%61uluniva%2Freal'])
    await assert.rejects(
      resetDemo(`postgres://owner:secret@localhost/${name}`, ['--yes']),
      /Bloqueado/,
    );
  assert.throws(() => validateReset('https://localhost/auluniva_demo', ['--yes']), /Bloqueado/);
  assert.throws(() => validateReset(undefined, ['--yes']), /válida/);
  assert.equal(
    validateReset('postgres://localhost/auluniva_test_123', ['--yes']),
    'postgres://localhost/auluniva_test_123',
  );
});

test('una institución real con prefijo permitido se rechaza antes de cualquier DELETE', async () => {
  const queries = [];
  const client = {
    async query(sql) {
      queries.push(sql);
      return {
        rowCount: sql.includes('JOIN auluniva.institutions') ? 1 : 0,
        rows: [{ id: 'institution', code: 'real' }],
      };
    },
  };
  await assert.rejects(clearDemo(client), /no es la institución demo/);
  assert.ok(queries.every((sql) => !sql.includes('DELETE')));
});

test('cuentas ajenas bloquean el borrado incluso en la institución demo', async () => {
  const queries = [];
  const client = {
    async query(sql) {
      queries.push(sql);
      return { rowCount: 1, rows: [{ id: 'institution', code: 'demo' }] };
    },
  };
  await assert.rejects(clearDemo(client), /cuentas ajenas/);
  assert.ok(queries.every((sql) => !sql.includes('DELETE')));
});
