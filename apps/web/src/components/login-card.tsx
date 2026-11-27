'use client';
import { useId, type FormEvent, type ReactNode } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { AccessPage } from '@auluniva/appearance/studio-document';
import { useAccessCopy } from './access-copy';

/** Same login presentation in the live access and Studio; preview cannot submit credentials. */
export function LoginCard({
  busy = false,
  onSubmit,
  children,
  page,
}: {
  busy?: boolean;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  children?: ReactNode;
  page?: AccessPage;
}) {
  const { t } = useLocale();
  const id = useId();
  const preview = !onSubmit;
  const copy = useAccessCopy('login', page);
  const Heading = copy.Heading;
  return (
    <section className="auth-panel" aria-labelledby={id + '-title'} aria-busy={busy}>
      <div className="panel-heading">
        <div>
          <Heading
            id={id + '-title'}
            className="access-custom-heading"
            data-title-size={copy.size}
            style={copy.style}
          >
            {copy.title}
          </Heading>
          {copy.page.composition!.loginDescription && (
            <p className="access-custom-copy">{copy.description}</p>
          )}
        </div>
      </div>
      <form
        className="institution-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.(event);
        }}
      >
        <div className="institution-field">
          <label htmlFor={id + '-email'}>{t('account.email')}</label>
          <input
            id={id + '-email'}
            name={preview ? undefined : 'email'}
            type="email"
            autoComplete={preview ? 'off' : 'username'}
            required={!preview}
            readOnly={preview}
            maxLength={254}
            disabled={busy}
          />
        </div>
        <div className="institution-field">
          <label htmlFor={id + '-password'}>{t('account.password')}</label>
          <input
            id={id + '-password'}
            name={preview ? undefined : 'password'}
            type="password"
            autoComplete={preview ? 'off' : 'current-password'}
            required={!preview}
            readOnly={preview}
            minLength={1}
            maxLength={128}
            disabled={busy}
          />
        </div>
        <button
          className="check-button"
          type={preview ? 'button' : 'submit'}
          disabled={busy}
          aria-disabled={preview || undefined}
        >
          {t(busy ? 'account.wait' : 'account.enter')}
        </button>
      </form>
      {children}
    </section>
  );
}
