'use client';

import { useLocale } from '../i18n/locale-provider';
import { ApertureArtwork } from './aperture-artwork';

export function WorkspaceIntro({
  section,
}: {
  section:
    | 'home'
    | 'organization'
    | 'access'
    | 'appearance'
    | 'studio'
    | 'course'
    | 'subject'
    | 'academic'
    | 'student';
}) {
  const { t } = useLocale();
  return (
    <div className="workspace-intro workspace-page-intro" data-section={section}>
      <div className="workspace-intro-copy">
        <h1>{t(`${section}.title`)}</h1>
        <p>{t(`${section}.intro`)}</p>
      </div>
      {section !== 'home' && section !== 'access' && (
        <ApertureArtwork className="workspace-intro-art" />
      )}
    </div>
  );
}
export function WorkspaceScope() {
  const { t } = useLocale();
  return <p className="workspace-development-note">{t('home.scope')}</p>;
}
