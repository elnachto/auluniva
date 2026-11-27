'use client';
import { useId, type Ref } from 'react';
import {
  contrastOnWhite,
  defaults,
  themeTokens,
  type AppearanceSettings,
} from '@auluniva/appearance';
import { useLocale } from '../i18n/locale-provider';
import { ChoiceField } from './ui/choice-field';
import type { StudioFamily } from './studio-preview';

export function AppearanceFields({
  value,
  family,
  onChange,
  colorRef,
}: {
  value: AppearanceSettings;
  family: StudioFamily;
  onChange: (value: AppearanceSettings) => void;
  colorRef: Ref<HTMLInputElement>;
}) {
  const { t, locale } = useLocale();
  const id = useId();
  const ratio = contrastOnWhite(value.brandColor);
  return (
    <div className="appearance-fields">
      {family === 'color' && (
        <div>
          <label htmlFor={id + '-color'}>{t('appearance.color')}</label>
          <div className="appearance-color-inputs">
            <input
              type="color"
              aria-label={t('appearance.colorPicker')}
              value={
                /^#[0-9a-f]{6}$/i.test(value.brandColor) ? value.brandColor : defaults.brandColor
              }
              onChange={(event) => onChange({ ...value, brandColor: event.target.value })}
            />
            <input
              ref={colorRef}
              id={id + '-color'}
              value={value.brandColor}
              maxLength={7}
              pattern="#[0-9a-fA-F]{6}"
              required
              spellCheck={false}
              autoComplete="off"
              aria-describedby={id + '-contrast'}
              aria-invalid={ratio < 4.5}
              onChange={(event) => onChange({ ...value, brandColor: event.target.value })}
            />
          </div>
          <p id={id + '-contrast'} className="field-help" aria-live="polite">
            {ratio >= 4.5
              ? t('appearance.contrast', {
                  ratio: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(ratio),
                })
              : t('appearance.lowContrast')}
          </p>
        </div>
      )}
      {family === 'type' && (
        <ChoiceField
          label={t('appearance.font')}
          value={value.headingFont}
          onChange={(headingFont) => onChange({ ...value, headingFont })}
          options={[
            {
              value: 'expressive',
              label: 'Bricolage Grotesque',
              preview: (
                <span
                  className="appearance-font-preview"
                  style={{ fontFamily: themeTokens(defaults)['--font-heading'] }}
                >
                  Aa
                </span>
              ),
            },
            {
              value: 'humanist',
              label: 'Hanken Grotesk',
              preview: (
                <span
                  className="appearance-font-preview"
                  style={{
                    fontFamily: themeTokens({ ...defaults, headingFont: 'humanist' })[
                      '--font-heading'
                    ],
                  }}
                >
                  Aa
                </span>
              ),
            },
          ]}
        />
      )}
      {family === 'surfaces' && (
        <>
          <ChoiceField
            label={t('appearance.corners')}
            value={value.corners}
            onChange={(corners) => onChange({ ...value, corners })}
            options={[
              {
                value: 'rounded',
                label: t('appearance.rounded'),
                preview: (
                  <i
                    className="appearance-shape"
                    style={{ borderRadius: themeTokens(defaults)['--radius-control'] }}
                  />
                ),
              },
              {
                value: 'soft',
                label: t('appearance.soft'),
                preview: (
                  <i
                    className="appearance-shape"
                    style={{
                      borderRadius: themeTokens({ ...defaults, corners: 'soft' })[
                        '--radius-control'
                      ],
                    }}
                  />
                ),
              },
            ]}
          />
          <ChoiceField
            label={t('appearance.canvas')}
            value={value.canvas}
            onChange={(canvas) => onChange({ ...value, canvas })}
            options={(['white', 'warm', 'mist'] as const).map((canvas) => ({
              value: canvas,
              label: t(`appearance.${canvas}`),
              preview: (
                <i
                  className="appearance-canvas"
                  style={{
                    backgroundColor: themeTokens({ ...defaults, canvas })['--workspace-canvas'],
                  }}
                />
              ),
            }))}
          />
          <ChoiceField
            label={t('appearance.spacing')}
            value={value.spacing}
            onChange={(spacing) => onChange({ ...value, spacing })}
            options={[
              { value: 'comfortable', label: t('appearance.comfortable') },
              { value: 'compact', label: t('appearance.compact') },
            ]}
          />
        </>
      )}
    </div>
  );
}
