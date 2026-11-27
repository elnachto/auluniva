'use client';
import { useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { saveTeachingGrant, type TeachingAccount } from '../lib/teaching-client';
import { TEACHING_TEMPLATES, type TeachingCapability } from '../lib/teaching-templates';
import { errorKey } from '../lib/ui-error';
import { PillButton } from './apertura';
import { CoursePicker } from './course-picker';
import { TeachingTemplatePicker } from './teaching-template-picker';

export function TeacherCourseAssign({
  account,
  onDone,
}: {
  account: TeachingAccount;
  onDone?: () => void;
}) {
  const { t } = useLocale();
  const [courseId, setCourseId] = useState('');
  const [caps, setCaps] = useState<TeachingCapability[]>([...TEACHING_TEMPLATES.holder]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ key: MessageKey; ok: boolean } | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!courseId || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await saveTeachingGrant(courseId, account.id, null, caps, true);
      setMessage({ key: 'admin.assign.saved', ok: true });
      setCourseId('');
      onDone?.();
    } catch (cause) {
      const key = errorKey(cause);
      setMessage({ key: key === 'teaching.duplicate' ? 'admin.assign.duplicate' : key, ok: false });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="teacher-course-assign" onSubmit={submit} aria-busy={busy}>
      <h3>{t('admin.assign.title', { name: account.name })}</h3>
      <CoursePicker value={courseId} onChange={setCourseId} disabled={busy} />
      <TeachingTemplatePicker
        id={'assign-' + account.id}
        value={caps}
        onChange={setCaps}
        disabled={busy}
      />
      <div className="roster-actions">
        <PillButton type="submit" disabled={busy || !courseId} arrow="right">
          {t(busy ? 'account.wait' : 'admin.assign.submit')}
        </PillButton>
        <p
          className="inline-feedback"
          data-state={message?.ok ? 'ok' : 'error'}
          role={message?.ok ? 'status' : 'alert'}
        >
          {message ? t(message.key) : ''}
        </p>
      </div>
    </form>
  );
}
