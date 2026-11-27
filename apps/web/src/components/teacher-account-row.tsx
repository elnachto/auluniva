'use client';
import { useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import {
  reissueTeacher,
  updateTeachingAccount,
  type TeachingAccount,
  type TeachingInvitation,
} from '../lib/teaching-client';
import { errorKey } from '../lib/ui-error';
import { useAccessReset } from './access-reset';
import { InvitationLink } from './invitation-link';
import { TeacherCourseAssign } from './teacher-course-assign';

function stateKey(a: TeachingAccount): MessageKey {
  if (!a.active || !a.teacherActive) return 'teaching.revoked';
  return a.activated ? 'teaching.activated' : 'teaching.pending';
}

export function TeacherAccountRow({
  account,
  onChange,
}: {
  account: TeachingAccount;
  onChange: (next: TeachingAccount) => void;
}) {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [link, setLink] = useState<TeachingInvitation | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  async function act(work: () => Promise<TeachingAccount>) {
    setBusy(true);
    setError(null);
    try {
      onChange(await work());
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }
  const usable = account.active && account.teacherActive;
  const resettable = usable && account.activated;
  const reset = useAccessReset({
    kind: 'teacher',
    accountId: account.id,
    name: account.name,
    className: 'organization-text-button',
  });
  return (
    <li
      className="teacher-row"
      data-state={usable ? (account.activated ? 'on' : 'pending') : 'off'}
    >
      <div className="teacher-row-main">
        <h3>{account.name}</h3>
        <p>{account.email}</p>
        {account.unitName && <p>{account.unitName}</p>}
        <span className="teacher-row-state">{t(stateKey(account))}</span>
      </div>
      <div className="teacher-row-actions">
        {usable && (
          <button
            type="button"
            className="organization-text-button"
            aria-expanded={assigning}
            onClick={() => setAssigning((v) => !v)}
          >
            {t('admin.teachers.assign')}
          </button>
        )}
        {usable && !account.activated && (
          <button
            type="button"
            className="organization-text-button"
            disabled={busy}
            onClick={() =>
              act(async () => {
                const r = await reissueTeacher(account);
                setLink(r);
                return r.account;
              })
            }
          >
            {t('teaching.reissue')}
          </button>
        )}
        {resettable && reset.trigger}
        {account.teacherActive && (
          <button
            type="button"
            className="organization-text-button"
            disabled={busy}
            onClick={() => act(() => updateTeachingAccount(account, !account.active))}
          >
            {t(account.active ? 'teaching.revoke' : 'teaching.restore')}
          </button>
        )}
      </div>
      {resettable && reset.result}
      {error && (
        <p className="inline-feedback" data-state="error" role="alert">
          {t(error)}
        </p>
      )}
      {link && (
        <InvitationLink
          kind="teacher"
          token={link.invitation.token}
          expiresAt={link.invitation.expiresAt}
        />
      )}
      {assigning && <TeacherCourseAssign account={account} />}
    </li>
  );
}
