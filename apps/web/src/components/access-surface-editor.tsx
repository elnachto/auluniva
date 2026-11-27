'use client';
import {
  accessPageOf,
  accessSurfaceOf,
  type AccessPage,
  type AccessSurface,
} from '@auluniva/appearance/studio-document';
import { useLocale } from '../i18n/locale-provider';
import { ChoiceField } from './ui/choice-field';

export function AccessSurfaceEditor({
  page,
  onChange,
}: {
  page: AccessPage;
  onChange: (page: AccessPage) => void;
}) {
  const { t } = useLocale();
  const surface = accessSurfaceOf(page.surface);
  function change(patch: Partial<AccessSurface>) {
    const next = accessPageOf(page);
    next.surface = { ...surface, ...patch };
    onChange(next);
  }
  const spaces = [
    { value: 'inherit' as const, label: t('studio.surfaceOriginal') },
    { value: 'compact' as const, label: t('studio.surfaceCompact') },
    { value: 'generous' as const, label: t('studio.surfaceGenerous') },
  ];
  return (
    <div className="studio-surface-editor">
      <ChoiceField
        label={t('studio.surfaceMaterial')}
        value={surface.material}
        onChange={(material) => change({ material })}
        options={[
          {
            value: 'solid',
            label: t('studio.surfaceSolid'),
            preview: (
              <span aria-hidden="true" className="studio-material-sample" data-material="solid" />
            ),
          },
          {
            value: 'glass',
            label: t('studio.surfaceGlass'),
            preview: (
              <span aria-hidden="true" className="studio-material-sample" data-material="glass" />
            ),
          },
        ]}
      />
      <p className="field-help">{t('studio.surfaceContrastHelp')}</p>
      <ChoiceField
        label={t('studio.surfaceShape')}
        value={surface.shape}
        onChange={(shape) => change({ shape })}
        options={[
          { value: 'inherit', label: t('studio.surfaceOriginal') },
          { value: 'square', label: t('studio.surfaceSquare') },
          { value: 'rounded', label: t('studio.surfaceRounded') },
        ]}
      />
      <ChoiceField
        label={t('studio.surfacePadding')}
        value={surface.padding}
        onChange={(padding) => change({ padding })}
        options={spaces}
      />
      <ChoiceField
        label={t('studio.surfaceGap')}
        value={surface.gap}
        onChange={(gap) => change({ gap })}
        options={spaces}
      />
      <button
        type="button"
        className="institution-refresh"
        onClick={() => {
          const next = accessPageOf(page);
          next.surface = accessSurfaceOf();
          onChange(next);
        }}
      >
        {t('studio.surfaceReset')}
      </button>
    </div>
  );
}
