'use client';

import { useId } from 'react';
import { useLocale } from '../i18n/locale-provider';

export function NewPasswordFields({ disabled }: { disabled: boolean }) {
  const { t } = useLocale();
  const id = useId();
  return (
    <>
      <div className="institution-field">
        <label htmlFor={id + '-new'}>{t('admin.password.new')}</label>
        <input
          id={id + '-new'}
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={15}
          maxLength={128}
          disabled={disabled}
          aria-describedby={id + '-help'}
        />
        <p id={id + '-help'}>{t('account.passwordHelp')}</p>
      </div>
      <div className="institution-field">
        <label htmlFor={id + '-confirm'}>{t('admin.password.confirm')}</label>
        <input
          id={id + '-confirm'}
          name="confirmation"
          type="password"
          autoComplete="new-password"
          required
          minLength={15}
          maxLength={128}
          disabled={disabled}
        />
      </div>
    </>
  );
}
