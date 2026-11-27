import assert from 'node:assert/strict';
import test from 'node:test';

const expectedDatabase = process.env.EXPECTED_DATABASE_STATUS ?? 'available';
if (!['available', 'unavailable'].includes(expectedDatabase)) {
  throw new Error('EXPECTED_DATABASE_STATUS debe ser available o unavailable.');
}
const apiOrigin = process.env.API_TEST_ORIGIN ?? 'http://127.0.0.1:3001';
const webOrigin = process.env.WEB_TEST_ORIGIN ?? 'http://127.0.0.1:3000';

test('la API sigue viva independientemente del estado de PostgreSQL', async () => {
  const response = await fetch(apiOrigin + '/api/v1/health/live', {
    signal: AbortSignal.timeout(6000),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { api: 'available' });
});

for (const [name, origin] of [
  ['API directa', apiOrigin],
  ['entrada web', webOrigin],
]) {
  test(name + ': disponibilidad coherente, sin caché y con fecha real', async () => {
    const response = await fetch(origin + '/api/v1/health/ready', {
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    assert.equal(response.status, expectedDatabase === 'available' ? 200 : 503);
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);
    const payload = await response.json();
    assert.equal(payload.api, 'available');
    assert.equal(payload.database, expectedDatabase);
    assert.equal(typeof payload.checkedAt, 'string');
    const checkedAt = Date.parse(payload.checkedAt);
    assert.ok(Number.isFinite(checkedAt));
    assert.ok(Math.abs(Date.now() - checkedAt) < 15000);
    assert.deepEqual(Object.keys(payload).sort(), ['api', 'checkedAt', 'database']);
  });
}
