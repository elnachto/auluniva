'use client';
import { useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { inviteTeacherDirect, type TeachingInvitation } from '../lib/teaching-client';
import { errorKey } from '../lib/ui-error';
import { PillButton } from './apertura';
import { InvitationLink } from './invitation-link';
import { TeacherCourseAssign } from './teacher-course-assign';

export function TeacherInviteForm({ onInvited }: { onInvited: () => void }) {
  const { t } = useLocale();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [created, setCreated] = useState<TeachingInvitation | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await inviteTeacherDirect({ name, email });
      setCreated(r);
      setName('');
      setEmail('');
      onInvited();
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="teacher-invite" aria-labelledby="teacher-invite-title">
      <h2 id="teacher-invite-title">{t('admin.teachers.inviteTitle')}</h2>
      <p>{t('admin.teachers.inviteHelp')}</p>
      <form className="teacher-invite-form" onSubmit={submit} aria-busy={busy}>
        <div className="institution-field">
          <label htmlFor="teacher-invite-name">{t('admin.teachers.name')}</label>
          <input
            id="teacher-invite-name"
            required
            minLength={2}
            maxLength={160}
            autoComplete="off"
            value={name}
            disabled={busy}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="institution-field">
          <label htmlFor="teacher-invite-email">{t('admin.teachers.email')}</label>
          <input
            id="teacher-invite-email"
            type="email"
            required
            maxLength={254}
            autoComplete="off"
            value={email}
            disabled={busy}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="roster-actions">
          <PillButton type="submit" disabled={busy} arrow="right">
            {t(busy ? 'account.wait' : 'admin.teachers.invite')}
          </PillButton>
          {error && (
            <p className="inline-feedback" data-state="error" role="alert">
              {t(error === 'teaching.duplicate' ? 'admin.roster.issueTaken' : error)}
            </p>
          )}
        </div>
      </form>
      {created && (
        <div className="teacher-invite-result">
          <p className="inline-feedback" data-state="ok" role="status">
            {t('admin.teachers.invited', { name: created.account.name })}
          </p>
          <InvitationLink
            kind="teacher"
            token={created.invitation.token}
            expiresAt={created.invitation.expiresAt}
          />
          <TeacherCourseAssign account={created.account} />
        </div>
      )}
    </section>
  );
}
