'use client';
import { useId, useMemo, useState, type ChangeEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { parseStudyPlan, planRows, type PlanCareer, type PlanError } from '../lib/study-plan';
import { importSubjects, type SubjectBatchResult } from '../lib/subjects-client';
import { errorKey } from '../lib/ui-error';
import { PillButton } from './apertura';

const planError: Record<PlanError, MessageKey> = {
  json: 'admin.plan.errorJson',
  shape: 'admin.plan.errorShape',
  empty: 'admin.plan.errorEmpty',
};

export function PlanImport({ onImported }: { onImported: () => void }) {
  const { t } = useLocale();
  const id = useId();
  const [careers, setCareers] = useState<PlanCareer[]>([]);
  const [career, setCareer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [result, setResult] = useState<{
    ready: number;
    results: SubjectBatchResult[];
    done: boolean;
  } | null>(null);
  const selected = careers.find((c) => c.name === career) ?? null;
  const rows = useMemo(
    () =>
      selected
        ? planRows(selected, (name, semester) =>
            semester
              ? t('admin.plan.descriptionSemester', { career: name, semester })
              : t('admin.plan.description', { career: name }),
          )
        : [],
    [selected, t],
  );
  async function readFile(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setResult(null);
    setCareers([]);
    setCareer('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setError('admin.plan.errorSize');
    const parsed = parseStudyPlan(await file.text());
    if ('error' in parsed) return setError(planError[parsed.error]);
    setCareers(parsed.careers);
  }
  async function run(dryRun: boolean) {
    setBusy(true);
    setError(null);
    try {
      const r = await importSubjects(rows, dryRun);
      setResult({ ...r, done: !dryRun });
      if (!dryRun) onImported();
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="plan-import" aria-labelledby={id + '-title'} aria-busy={busy}>
      <h2 id={id + '-title'}>{t('admin.plan.title')}</h2>
      <p>{t('admin.plan.help')}</p>
      <div className="institution-field">
        <label htmlFor={id + '-file'}>{t('admin.plan.file')}</label>
        <input id={id + '-file'} type="file" accept=".json,application/json" onChange={readFile} />
      </div>
      {careers.length > 0 && (
        <div className="institution-field">
          <label htmlFor={id + '-career'}>{t('admin.plan.career')}</label>
          <select
            id={id + '-career'}
            value={career}
            disabled={busy}
            onChange={(e) => {
              setCareer(e.target.value);
              setResult(null);
            }}
          >
            <option value="">{t('admin.plan.chooseCareer')}</option>
            {careers.map((c) => (
              <option key={c.name} value={c.name}>
                {t('admin.plan.careerOption', { name: c.name, count: c.subjects.length })}
              </option>
            ))}
          </select>
        </div>
      )}
      {selected && (
        <p className="roster-summary">
          {t('admin.plan.selected', { count: rows.length, skipped: selected.skipped })}
        </p>
      )}
      <div className="roster-actions">
        <PillButton tone="quiet" disabled={busy || !rows.length} onClick={() => run(true)}>
          {t('admin.plan.preview')}
        </PillButton>
        {result && !result.done && result.ready > 0 && (
          <PillButton disabled={busy} arrow="right" onClick={() => run(false)}>
            {t('admin.plan.import', { count: result.ready })}
          </PillButton>
        )}
        <p className="inline-feedback" data-state={error ? 'error' : 'ok'} role="status">
          {error
            ? t(error)
            : result
              ? t(result.done ? 'admin.plan.done' : 'admin.plan.summary', {
                  ready: result.ready,
                  existing: result.results.length - result.ready,
                })
              : ''}
        </p>
      </div>
      {result && (
        <ol className="roster-rows" aria-label={t('admin.plan.rowsLabel')}>
          {result.results.map((r) => (
            <li key={r.index} data-state={r.issue ? 'error' : result.done ? 'created' : 'ready'}>
              <div className="roster-row-main">
                <span className="roster-line">{r.code.toUpperCase()}</span>
                <strong>{r.name}</strong>
                <span className="roster-state">
                  {t(
                    r.issue === 'exists'
                      ? 'admin.plan.exists'
                      : r.issue === 'duplicate'
                        ? 'admin.plan.duplicate'
                        : result.done
                          ? 'admin.plan.created'
                          : 'admin.roster.ready',
                  )}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
