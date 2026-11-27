'use client';
import { useEffect, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { can } from '../lib/identity-client';
import {
  inviteTeachersBatch,
  teachingAccounts,
  type TeachingAccount,
} from '../lib/teaching-client';
import { errorKey } from '../lib/ui-error';
import { EmptyState, PageHeading, VolumeObject } from './apertura';
import { RosterImport } from './roster-import';
import { useSession } from './session-provider';
import { TeacherAccountRow } from './teacher-account-row';
import { TeacherInviteForm } from './teacher-invite-form';

export function TeacherDirectory() {
  const { t } = useLocale();
  const { session, loading: sessionLoading } = useSession();
  const [q, setQ] = useState('');
  const [after, setAfter] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState<{
    accounts: TeachingAccount[];
    nextCursor: string | null;
  } | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const allowed = !!session && can(session, 'teaching:manage') && can(session, 'teacher:manage');
  useEffect(() => {
    if (!allowed) return;
    const abort = new AbortController();
    const timer = setTimeout(
      () => {
        teachingAccounts(q, after, abort.signal)
          .then((r) => {
            if (!abort.signal.aborted) {
              setPage(r);
              setError(null);
            }
          })
          .catch((e) => {
            if (!abort.signal.aborted) setError(errorKey(e));
          });
      },
      q ? 250 : 0,
    );
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [allowed, q, after, revision]);
  const refresh = () => setRevision((v) => v + 1);
  if (sessionLoading) return <p role="status">{t('account.loading')}</p>;
  if (!allowed)
    return (
      <p className="status-message" data-state="unavailable" role="alert">
        {t('error.access')}
      </p>
    );
  return (
    <div className="admin-page teacher-directory">
      <PageHeading
        size="compact"
        primary={t('admin.teachers.title')}
        secondary={t('admin.teachers.titleAccent')}
        lead={t('admin.teachers.lead')}
        aside={<VolumeObject kind="forum" size="md" />}
      />
      <div className="admin-columns">
        <TeacherInviteForm onInvited={refresh} />
        <RosterImport
          kind="teacher"
          submit={(rows, dryRun) => inviteTeachersBatch(rows, dryRun)}
          onCreated={refresh}
        />
      </div>
      <section className="teacher-list" aria-labelledby="teacher-list-title">
        <div className="admin-section-heading">
          <h2 id="teacher-list-title">{t('admin.teachers.listTitle')}</h2>
          <div className="institution-field">
            <label htmlFor="teacher-search">{t('teaching.search')}</label>
            <input
              id="teacher-search"
              type="search"
              maxLength={80}
              value={q}
              placeholder={t('admin.teachers.searchHelp')}
              onChange={(e) => {
                setQ(e.target.value);
                setAfter(null);
              }}
            />
          </div>
        </div>
        {error && (
          <p className="status-message" data-state="unavailable" role="alert">
            {t(error)}
          </p>
        )}
        {!page && !error && <p role="status">{t('account.loading')}</p>}
        {page && !page.accounts.length && (
          <EmptyState
            kind="forum"
            title={t(q ? 'admin.teachers.noMatch' : 'admin.teachers.empty')}
            description={t('admin.teachers.emptyHelp')}
          />
        )}
        {page && page.accounts.length > 0 && (
          <ul className="teacher-rows">
            {page.accounts.map((a) => (
              <TeacherAccountRow
                key={a.id}
                account={a}
                onChange={(next) =>
                  setPage((p) =>
                    p
                      ? { ...p, accounts: p.accounts.map((x) => (x.id === next.id ? next : x)) }
                      : p,
                  )
                }
              />
            ))}
          </ul>
        )}
        {page && (after || page.nextCursor) && (
          <nav className="unit-pagination" aria-label={t('teaching.pages')}>
            <button
              className="organization-text-button"
              type="button"
              disabled={!after}
              onClick={() => setAfter(null)}
            >
              {t('organization.firstPage')}
            </button>
            <button
              className="organization-text-button"
              type="button"
              disabled={!page.nextCursor}
              onClick={() => setAfter(page.nextCursor)}
            >
              {t('organization.nextPage')}
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
