'use client';
import { useId, useState, type ChangeEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { parseRosterCsv, type RosterParseError, type RosterRow } from '../lib/csv-roster';
import type { RosterResult } from '../lib/teaching-client';
import { errorKey } from '../lib/ui-error';
import { PillButton } from './apertura';
import { RosterResults } from './roster-results';

type Submit = (
  rows: { name: string; email: string }[],
  dryRun: boolean,
) => Promise<{ ready: number; results: RosterResult<unknown>[] }>;
const parseError: Record<RosterParseError, MessageKey> = {
  empty: 'admin.roster.parseEmpty',
  columns: 'admin.roster.parseColumns',
  tooMany: 'admin.roster.parseTooMany',
};

export function RosterImport({
  kind,
  submit,
  onCreated,
}: {
  kind: 'teacher' | 'student';
  submit: Submit;
  onCreated?: () => void;
}) {
  const { t } = useLocale();
  const id = useId();
  const [text, setText] = useState('');
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [result, setResult] = useState<{
    ready: number;
    results: RosterResult<unknown>[];
    created: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  function reset(next: string) {
    setText(next);
    setRows([]);
    setResult(null);
    setError(null);
  }
  async function readFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) return setError('admin.roster.fileTooLarge');
    reset(await file.text());
  }
  async function run(dryRun: boolean) {
    setError(null);
    const parsed = dryRun ? parseRosterCsv(text) : { rows, error: null };
    if (parsed.error) return setError(parseError[parsed.error]);
    setBusy(true);
    try {
      const r = await submit(
        parsed.rows.map(({ name, email }) => ({ name, email })),
        dryRun,
      );
      setRows(parsed.rows);
      setResult({ ...r, created: !dryRun });
      if (!dryRun) onCreated?.();
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }
  const issues = result ? result.results.filter((r) => r.issue).length : 0;
  return (
    <section className="roster-import" aria-labelledby={id + '-title'} aria-busy={busy}>
      <h2 id={id + '-title'}>
        {t(kind === 'teacher' ? 'admin.roster.titleTeachers' : 'admin.roster.titleStudents')}
      </h2>
      <p>{t('admin.roster.help')}</p>
      <div className="roster-input">
        <label htmlFor={id + '-file'}>{t('admin.roster.file')}</label>
        <input
          id={id + '-file'}
          type="file"
          accept=".csv,text/csv,text/plain"
          disabled={busy}
          onChange={readFile}
        />
        <label htmlFor={id + '-text'}>{t('admin.roster.paste')}</label>
        <textarea
          id={id + '-text'}
          rows={5}
          value={text}
          disabled={busy}
          placeholder={t('admin.roster.placeholder')}
          onChange={(e) => reset(e.target.value)}
        />
      </div>
      <div className="roster-actions">
        <PillButton tone="quiet" disabled={busy || !text.trim()} onClick={() => run(true)}>
          {t('admin.roster.preview')}
        </PillButton>
        {result && !result.created && result.ready > 0 && (
          <PillButton disabled={busy} arrow="right" onClick={() => run(false)}>
            {t('admin.roster.invite', { count: result.ready })}
          </PillButton>
        )}
      </div>
      <p className="roster-summary" role="status">
        {busy
          ? t('account.wait')
          : result
            ? t(result.created ? 'admin.roster.summaryCreated' : 'admin.roster.summary', {
                ready: result.ready,
                issues,
              })
            : ''}
      </p>
      {error && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      {result && (
        <RosterResults
          kind={kind}
          rows={rows}
          results={result.results}
          created={result.created}
        />
      )}
    </section>
  );
}
