import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_ACCOUNTS, isPublicDemoAccountsEnabled } from '../src/lib/demo-accounts.ts';
import { translate } from '../src/i18n/catalog.ts';

test('PUBLIC_DEMO_ACCOUNTS solo habilita la sección cuando vale exactamente true', () => {
  assert.equal(isPublicDemoAccountsEnabled({ PUBLIC_DEMO_ACCOUNTS: 'true' }), true);
  assert.equal(isPublicDemoAccountsEnabled({ PUBLIC_DEMO_ACCOUNTS: 'false' }), false);
  assert.equal(isPublicDemoAccountsEnabled({ PUBLIC_DEMO_ACCOUNTS: '1' }), false);
  assert.equal(isPublicDemoAccountsEnabled({}), false);
});

test('las tres cuentas demo cubren estudiante, docente y administración con textos en es y en', () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((item) => item.id),
    ['student', 'teacher', 'admin'],
  );
  for (const locale of ['es', 'en']) {
    assert.ok(translate(locale, 'demoAccounts.title').length > 0);
    assert.ok(translate(locale, 'demoAccounts.copy').length > 0);
    assert.ok(translate(locale, 'demoAccounts.copied').length > 0);
    for (const account of DEMO_ACCOUNTS) {
      assert.ok(translate(locale, account.roleKey).length > 0);
      assert.ok(account.email.includes('@demo.auluniva.test'));
      assert.ok(account.password.length >= 15);
    }
  }
});
