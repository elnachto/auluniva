import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  defaults,
  initialAppearance,
  contrastOnWhite,
  validSettings,
  validAppearance,
  themeTokens,
} from '../index.js';
test('contraste usa luminancia sRGB sin redondear el umbral y rechaza valores ejecutables', () => {
  assert.equal(contrastOnWhite('#000000'), 21);
  assert.equal(contrastOnWhite('#ffffff'), 1);
  assert.ok(contrastOnWhite('#767676') >= 4.5);
  assert.ok(contrastOnWhite('#777777') < 4.5);
  for (const color of ['red', '#fff', 'url(https://ajena.test)', '#000000; color:red', null])
    assert.equal(contrastOnWhite(color), 0);
});
test('valores predeterminados y opciones mantienen el contrato versionado', () => {
  assert.ok(validAppearance(initialAppearance));
  assert.ok(
    validSettings({ ...defaults, headingFont: 'humanist', corners: 'soft', brandColor: '#245a49' }),
  );
  for (const value of [
    { ...defaults, headingFont: 'https://font.test' },
    { ...defaults, corners: '1px;display:none' },
    { ...defaults, brandColor: '#ffff00' },
    [],
  ])
    assert.equal(validSettings(value), false);
  assert.equal(validAppearance({ ...initialAppearance, schemaVersion: 1 }), false);
  assert.equal(validAppearance({ ...initialAppearance, version: 1, updatedAt: null }), false);
});
test('fondo y espaciado solo proyectan opciones validadas y mantienen controles táctiles', () => {
  for (const canvas of ['white', 'warm', 'mist'])
    for (const spacing of ['comfortable', 'compact']) {
      assert.ok(validSettings({ ...defaults, canvas, spacing }));
      const tokens = themeTokens({ ...defaults, canvas, spacing });
      assert.match(tokens['--workspace-canvas'], /^#[0-9a-f]{6}$/);
      assert.ok(contrastOnWhite('#666666') / contrastOnWhite(tokens['--workspace-canvas']) >= 4.5);
      assert.equal(tokens['--workspace-control-height'], undefined);
    }
  for (const value of [
    { ...defaults, canvas: 'url(https://external.test)' },
    { ...defaults, spacing: '0;display:none' },
    { ...defaults, canvas: null },
  ]) {
    assert.equal(validSettings(value), false);
    assert.deepEqual(themeTokens(value), themeTokens(defaults));
  }
  assert.notEqual(
    themeTokens(defaults)['--workspace-panel-padding'],
    themeTokens({ ...defaults, spacing: 'compact' })['--workspace-panel-padding'],
  );
});
test('proyección CSS descarta claves extra y vuelve a valores seguros ante entradas inválidas', () => {
  const tokens = themeTokens({
    ...defaults,
    '--color-text': 'transparent',
    css: 'body{display:none}',
  });
  assert.equal(tokens['--color-text'], undefined);
  assert.equal(tokens.css, undefined);
  assert.deepEqual(themeTokens({ brandColor: 'javascript:alert(1)' }), themeTokens(defaults));
  assert.match(themeTokens({ ...defaults, headingFont: 'humanist' })['--font-heading'], /Hanken/);
  assert.equal(themeTokens({ ...defaults, corners: 'soft' })['--radius-panel'], '1rem');
});
test('tintes derivados conservan contraste de texto de navegación y botones', () => {
  // Colores distribuidos en los extremos de canales; verifica combinaciones reales.
  for (let r = 0; r <= 255; r += 17)
    for (let g = 0; g <= 255; g += 17)
      for (let b = 0; b <= 255; b += 17) {
        const color = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
        if (contrastOnWhite(color) < 4.5) continue;
        const tokens = themeTokens({ ...defaults, brandColor: color });
        assert.ok(contrastOnWhite(tokens['--color-brand-hover']) >= 4.5);
        const foregroundLuminance = 1.05 / contrastOnWhite(tokens['--color-deep']) - 0.05;
        const tintLuminance = 1.05 / contrastOnWhite(tokens['--color-tint']) - 0.05;
        assert.ok((tintLuminance + 0.05) / (foregroundLuminance + 0.05) >= 4.5, color);
      }
});
