'use client';

import Link from 'next/link';
import { useState } from 'react';
import { translate, type Locale } from '../i18n/catalog';
import type { DemoAccountItem } from '../lib/demo-accounts';

export function DemoAccountsSection({
  locale,
  accounts,
}: {
  locale: Locale;
  accounts: readonly DemoAccountItem[];
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  async function copyValue(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopiedId(key);
    window.setTimeout(() => {
      setCopiedId((current) => (current === key ? null : current));
    }, 2000);
  }

  return (
    <section id="demo" className="demo-accounts-section" aria-labelledby="demo-accounts-title">
      <div className="demo-accounts-intro">
        <h2 id="demo-accounts-title">
          {t('demoAccounts.title')}
          <br />
          <em>{t('demoAccounts.subtitle')}</em>
        </h2>
        <p>{t('demoAccounts.note')}</p>
      </div>
      <div className="demo-accounts-grid">
        {accounts.map((account) => {
          const emailKey = `${account.id}-email`;
          const passwordKey = `${account.id}-password`;
          return (
            <article key={account.id} className="demo-account-card">
              <h3>{t(account.roleKey)}</h3>
              <dl className="demo-account-fields">
                <div className="demo-credential-row">
                  <div>
                    <dt>{t('demoAccounts.emailLabel')}</dt>
                    <dd>
                      <code>{account.email}</code>
                    </dd>
                  </div>
                  <button
                    type="button"
                    className="demo-copy-btn"
                    onClick={() => void copyValue(emailKey, account.email)}
                  >
                    {copiedId === emailKey ? t('demoAccounts.copied') : t('demoAccounts.copy')}
                  </button>
                </div>
                <div className="demo-credential-row">
                  <div>
                    <dt>{t('demoAccounts.passwordLabel')}</dt>
                    <dd>
                      <code>{account.password}</code>
                    </dd>
                  </div>
                  <button
                    type="button"
                    className="demo-copy-btn"
                    onClick={() => void copyValue(passwordKey, account.password)}
                  >
                    {copiedId === passwordKey ? t('demoAccounts.copied') : t('demoAccounts.copy')}
                  </button>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {copiedId ? t('demoAccounts.copied') : ''}
      </p>
      <div className="demo-accounts-actions">
        <Link className="primary-link" href="/acceso">
          {t('demoAccounts.goToAccess')} <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  );
}
