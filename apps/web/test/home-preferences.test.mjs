import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  defaultHomePreferences,
  homePreferenceKey,
  parseHomePreferences,
} from '../src/lib/home-preferences.ts';
const id = 'a1234567-1234-1234-1234-123456789abc';
test('preferencias corruptas, excesivas o ajenas al contrato no contaminan el inicio', () => {
  for (const value of [
    null,
    'bad',
    '[]',
    JSON.stringify({ version: 2, view: 'cards', favorites: [] }),
    JSON.stringify({ version: 1, view: 'html', favorites: [] }),
    JSON.stringify({ version: 1, view: 'cards', favorites: ['<script>'] }),
    JSON.stringify({ version: 1, view: 'cards', favorites: Array(101).fill(id) }),
    'x'.repeat(5001),
  ])
    assert.deepEqual(parseHomePreferences(value), defaultHomePreferences());
});
test('solo conserva vista e identificadores únicos; clave separada por cuenta e institución', () => {
  assert.deepEqual(
    parseHomePreferences(
      JSON.stringify({
        version: 1,
        view: 'list',
        favorites: [id, id.toUpperCase()],
        role: 'administrator',
        email: 'private',
      }),
    ),
    { version: 1, view: 'list', favorites: [id] },
  );
  assert.notEqual(homePreferenceKey('i', 'u'), homePreferenceKey('i', 'v'));
  assert.notEqual(homePreferenceKey('i', 'u'), homePreferenceKey('j', 'u'));
  assert.notEqual(homePreferenceKey('a:b', 'c'), homePreferenceKey('a', 'b:c'));
  const a = defaultHomePreferences();
  a.favorites.push(id);
  assert.deepEqual(defaultHomePreferences().favorites, []);
});
