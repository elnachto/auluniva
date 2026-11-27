import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DEMO_ACCOUNTS,
  isPublicDemoAccountsEnabled,
  publicDemoAccounts,
} from '../src/lib/demo-accounts.ts';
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

const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
const sources = readdirSync(sourceRoot, { recursive: true })
  .map((name) => String(name).replaceAll('\\', '/'))
  .filter((name) => /\.(ts|tsx)$/.test(name))
  .map((name) => ({ name, text: readFileSync(sourceRoot + name, 'utf8') }));

test('sin PUBLIC_DEMO_ACCOUNTS=true el servidor no entrega ninguna cuenta', () => {
  for (const value of [undefined, 'false', 'TRUE', '1', ''])
    assert.deepEqual(publicDemoAccounts({ PUBLIC_DEMO_ACCOUNTS: value }), []);
  assert.equal(publicDemoAccounts({ PUBLIC_DEMO_ACCOUNTS: 'true' }), DEMO_ACCOUNTS);
});

test('ningún componente de cliente importa las cuentas: solo viajan como propiedades', () => {
  const clients = sources.filter(({ text }) => /^'use client';/.test(text));
  assert.ok(clients.length > 10);
  for (const { name, text } of clients)
    assert.doesNotMatch(text, /import (?!type\b)[^;]*from '[^']*lib\/demo-accounts'/, name);
  const importers = sources.filter(({ text }) => /from '[^']*lib\/demo-accounts'/.test(text));
  assert.deepEqual(importers.map(({ name }) => name).sort(), [
    'app/page.tsx',
    'components/demo-accounts-section.tsx',
  ]);
});

test('las contraseñas demo están en un solo módulo de la web', () => {
  for (const account of DEMO_ACCOUNTS)
    assert.deepEqual(
      sources.filter(({ text }) => text.includes(account.password)).map(({ name }) => name),
      ['lib/demo-accounts.ts'],
    );
});

test('la portada decide en cada petición, no al compilar', () => {
  const page = sources.find(({ name }) => name === 'app/page.tsx').text;
  assert.match(
    page,
    /await connection\(\);\s*const demoAccounts = publicDemoAccounts\(process\.env\);/,
  );
});
