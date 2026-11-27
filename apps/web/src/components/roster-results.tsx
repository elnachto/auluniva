'use client';
import { useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import type { RosterRow } from '../lib/csv-roster';
import type { RosterIssue, RosterResult } from '../lib/teaching-client';
import { InvitationLink, invitationUrl } from './invitation-link';

const issueLabel: Record<RosterIssue, MessageKey> = {
  name: 'admin.roster.issueName',
  email: 'admin.roster.issueEmail',
  duplicate: 'admin.roster.issueDuplicate',
  taken: 'admin.roster.issueTaken',
};

export function RosterResults({
  kind,
  rows,
  results,
  created,
}: {
  kind: 'teacher' | 'student';
  rows: RosterRow[];
  results: RosterResult<unknown>[];
  created: boolean;
}) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  const links = results.filter((r) => r.invitation);
  async function copyAll() {
    const text = links
      .map((r) => [r.name, r.email, invitationUrl(kind, r.invitation!.token)].join('\t'))
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="roster-results">
      {created && links.length > 0 && (
        <div className="roster-copy-all">
          <button type="button" className="invitation-copy" onClick={copyAll}>
            {t('admin.roster.copyAll', { count: links.length })}
          </button>
          <p role="status">{copied ? t('admin.roster.copiedAll') : ''}</p>
        </div>
      )}
      <ol className="roster-rows" aria-label={t('admin.roster.rowsLabel')}>
        {results.map((r) => (
          <li key={r.index} data-state={r.issue ? 'error' : created ? 'created' : 'ready'}>
            <div className="roster-row-main">
              <span className="roster-line">
                {t('admin.roster.line', { line: rows[r.index]?.line ?? r.index + 1 })}
              </span>
              <strong>{r.name || '—'}</strong>
              <span>{r.email || '—'}</span>
              <span className="roster-state">
                {r.issue
                  ? t(issueLabel[r.issue])
                  : t(created ? 'admin.roster.created' : 'admin.roster.ready')}
              </span>
            </div>
            {r.invitation && (
              <InvitationLink
                kind={kind}
                token={r.invitation.token}
                expiresAt={r.invitation.expiresAt}
                label={t('admin.roster.linkFor', { name: r.name })}
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
