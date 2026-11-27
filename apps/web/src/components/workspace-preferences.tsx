'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useLocale } from '../i18n/locale-provider';
import { languageNames, locales } from '../i18n/catalog';
import { ChoiceField } from './ui/choice-field';
import { WorkspaceMotionControl, type useWorkspaceMotion } from './workspace-motion';

export function WorkspacePreferences({
  motion,
}: {
  motion: ReturnType<typeof useWorkspaceMotion>;
}) {
  const { locale, setLocale, t } = useLocale();
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);
  return (
    <>
      <button
        type="button"
        className="workspace-preferences-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M4 17h16" />
          <circle cx="9" cy="7" r="3" />
          <circle cx="15" cy="17" r="3" />
        </svg>
        {t('shell.preferences')}
      </button>
      <dialog
        ref={dialog}
        id={id}
        className="workspace-dialog workspace-preferences"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-help`}
        onClose={() => setOpen(false)}
      >
        <div className="workspace-dialog-heading">
          <h2 id={`${id}-title`}>{t('shell.preferences')}</h2>
          <button
            type="button"
            className="workspace-dialog-close"
            autoFocus
            aria-label={t('shell.closePreferences')}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <p id={`${id}-help`}>{t('shell.preferencesHelp')}</p>
        <ChoiceField
          label={t('shell.language')}
          value={locale}
          onChange={setLocale}
          options={locales.map((value) => ({
            value,
            label: <span lang={value}>{languageNames[value]}</span>,
          }))}
        />
        <div className="workspace-preferences-motion">
          <h3>{t('shell.motionControl')}</h3>
          <WorkspaceMotionControl motion={motion} />
          <p>{t(motion.reduced ? 'shell.systemMotion' : 'shell.motionHelp')}</p>
        </div>
      </dialog>
    </>
  );
}
