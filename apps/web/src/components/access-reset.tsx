'use client';

import { useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { createAccessReset, PasswordError } from '../lib/password-client';
import { InvitationLink } from './invitation-link';

interface AccessResetTarget {
  kind: 'student' | 'teacher';
  accountId: string;
  name: string;
  className: string;
}

export function AccessReset(target: AccessResetTarget) {
  const { trigger, result } = useAccessReset(target);
  return (
    <>
      {trigger}
      {result}
    </>
  );
}

export function useAccessReset({ kind, accountId, name, className }: AccessResetTarget) {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ token: string; expiresAt: string } | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  async function generate() {
    setBusy(true);
    setError(null);
    setLink(null);
    try {
      setLink(await createAccessReset(kind, accountId));
    } catch (cause) {
      setError(cause instanceof PasswordError ? cause.key : 'error.operation');
    } finally {
      setBusy(false);
    }
  }
  const trigger = (
    <button
      type="button"
      className={className}
      disabled={busy}
      aria-label={t('admin.reset.generateLabel', { name })}
      onClick={() => void generate()}
    >
      {t(busy ? 'account.wait' : 'admin.reset.generate')}
    </button>
  );
  const result = (link || error) && (
    <div className="access-reset-result">
      {link && (
        <>
          <InvitationLink
            kind="reset"
            token={link.token}
            expiresAt={link.expiresAt}
            label={t('admin.reset.linkLabel', { name })}
          />
          <p className="invitation-link-note">{t('admin.reset.linkHelp')}</p>
        </>
      )}
      {error && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
    </div>
  );
  return { trigger, result };
}
