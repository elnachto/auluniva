'use client';
import { useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { parseEmailList } from '../lib/csv-roster';
import {
  enrollMany,
  type BulkEnrollmentResult,
  type EnrollmentOutcome,
  type StudentAccount,
} from '../lib/student-client';
import { errorKey } from '../lib/ui-error';
import { PillButton } from './apertura';
import { StudentMultiPicker } from './student-multi-picker';

const outcomeLabel: Record<EnrollmentOutcome, MessageKey> = {
  enrolled: 'admin.bulk.enrolled',
  reactivated: 'admin.bulk.reactivated',
  already: 'admin.bulk.already',
  notFound: 'admin.bulk.notFound',
  inactive: 'admin.bulk.inactive',
};

export function CourseBulkEnrollment({
  courseId,
  onDone,
}: {
  courseId: string;
  onDone: () => void;
}) {
  const { t } = useLocale();
  const [mode, setMode] = useState<'pick' | 'paste'>('pick');
  const [selected, setSelected] = useState(new Map<string, StudentAccount>());
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [preview, setPreview] = useState<{ results: BulkEnrollmentResult[]; done: boolean } | null>(
    null,
  );
  const targets =
    mode === 'pick'
      ? { accountIds: [...selected.keys()], emails: [] }
      : { accountIds: [], emails: parseEmailList(text) };
  const count = targets.accountIds.length + targets.emails.length;
  async function run(dryRun: boolean) {
    setBusy(true);
    setError(null);
    try {
      const results = await enrollMany(courseId, targets, dryRun);
      setPreview({ results, done: !dryRun });
      if (!dryRun) {
        setSelected(new Map());
        setText('');
        onDone();
      }
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }
  const changes = preview?.results.filter((r) => ['enrolled', 'reactivated'].includes(r.outcome));
  return (
    <div className="course-bulk-enrollment" aria-busy={busy}>
      <fieldset className="bulk-mode" disabled={busy}>
        <legend>{t('admin.bulk.mode')}</legend>
        {(['pick', 'paste'] as const).map((m) => (
          <label key={m} data-selected={mode === m}>
            <input
              type="radio"
              name={'bulk-mode-' + courseId}
              checked={mode === m}
              onChange={() => {
                setMode(m);
                setPreview(null);
              }}
            />
            {t(m === 'pick' ? 'admin.bulk.modePick' : 'admin.bulk.modePaste')}
          </label>
        ))}
      </fieldset>
      {mode === 'pick' ? (
        <StudentMultiPicker
          selected={selected}
          onChange={(next) => {
            setSelected(next);
            setPreview(null);
          }}
          disabled={busy}
        />
      ) : (
        <div className="institution-field">
          <label htmlFor={'bulk-emails-' + courseId}>{t('admin.bulk.emails')}</label>
          <textarea
            id={'bulk-emails-' + courseId}
            rows={5}
            value={text}
            disabled={busy}
            placeholder={t('admin.bulk.emailsHelp')}
            onChange={(e) => {
              setText(e.target.value);
              setPreview(null);
            }}
          />
        </div>
      )}
      <div className="roster-actions">
        <PillButton tone="quiet" disabled={busy || !count} onClick={() => run(true)}>
          {t('admin.bulk.preview', { count })}
        </PillButton>
        {preview && !preview.done && !!changes?.length && (
          <PillButton disabled={busy} arrow="right" onClick={() => run(false)}>
            {t('admin.bulk.confirm', { count: changes.length })}
          </PillButton>
        )}
        <p className="inline-feedback" data-state={error ? 'error' : 'ok'} role="status">
          {error
            ? t(error)
            : preview?.done
              ? t('admin.bulk.done', { count: changes?.length ?? 0 })
              : ''}
        </p>
      </div>
      {preview && (
        <ul className="roster-rows bulk-results">
          {preview.results.map((r) => (
            <li
              key={r.key}
              data-state={['notFound', 'inactive'].includes(r.outcome) ? 'error' : 'ready'}
            >
              <div className="roster-row-main">
                <strong>{r.account?.name ?? r.key}</strong>
                {r.account && <span>{r.account.email}</span>}
                <span className="roster-state">{t(outcomeLabel[r.outcome])}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
