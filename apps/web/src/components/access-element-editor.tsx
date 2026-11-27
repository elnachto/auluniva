'use client';
import { useId } from 'react';
import {
  accessPageOf,
  defaultAccessPage,
  type AccessElement,
  type AccessPage,
} from '@auluniva/appearance/studio-document';
import { useLocale } from '../i18n/locale-provider';
import { languageNames, locales, translate, type Locale, type MessageKey } from '../i18n/catalog';
import { ChoiceField } from './ui/choice-field';

export function AccessElementEditor({
  page,
  element,
  language,
  onLanguage,
  onChange,
}: {
  page: AccessPage;
  element: AccessElement;
  language: Locale;
  onLanguage: (value: Locale) => void;
  onChange: (value: AccessPage) => void;
}) {
  const { t } = useLocale();
  const id = useId();
  const block = page[element];
  const originals: Record<'title' | 'description' | 'note', MessageKey> =
    element === 'welcome'
      ? { title: 'access.title', description: 'access.intro', note: 'access.welcomeNote' }
      : {
          title: 'account.loginTitle',
          description: 'account.loginIntro',
          note: 'access.welcomeNote',
        };
  function edit(field: 'title' | 'description' | 'note', value: string) {
    const next = accessPageOf(page);
    const target = field === 'note' ? next.welcome.note : next[element][field];
    target[language] = value === '' ? null : value;
    onChange(next);
  }
  function style(value: Partial<typeof block.heading>) {
    const next = accessPageOf(page);
    next[element].heading = { ...next[element].heading, ...value };
    onChange(next);
  }
  return (
    <div className="studio-element-editor">
      <p className="field-help">{t('studio.publicCopy')}</p>
      <ChoiceField
        label={t('studio.contentLanguage')}
        value={language}
        onChange={onLanguage}
        options={locales.map((value) => ({ value, label: languageNames[value] }))}
      />
      <p className="field-help">{t('studio.inheritCopy')}</p>
      <div className="institution-field">
        <label htmlFor={id + '-title'}>{t('studio.titleText')}</label>
        <input
          id={id + '-title'}
          value={block.title[language] ?? ''}
          maxLength={160}
          placeholder={translate(language, originals.title)}
          onChange={(event) => edit('title', event.target.value)}
        />
      </div>
      <div className="institution-field">
        <label htmlFor={id + '-description'}>{t('studio.descriptionText')}</label>
        <textarea
          id={id + '-description'}
          rows={3}
          value={block.description[language] ?? ''}
          maxLength={1200}
          placeholder={translate(language, originals.description)}
          onChange={(event) => edit('description', event.target.value)}
        />
      </div>
      {element === 'welcome' && (
        <div className="institution-field">
          <label htmlFor={id + '-note'}>{t('studio.noteText')}</label>
          <textarea
            id={id + '-note'}
            rows={2}
            value={page.welcome.note[language] ?? ''}
            maxLength={400}
            placeholder={translate(language, originals.note)}
            onChange={(event) => edit('note', event.target.value)}
          />
        </div>
      )}
      <details className="studio-element-style">
        <summary>{t('studio.headingStyle')}</summary>
        <ChoiceField
          label={t('studio.headingAlignment')}
          value={block.heading.align ?? 'start'}
          onChange={(align) => style({ align })}
          options={[
            { value: 'start', label: t('studio.alignStart') },
            { value: 'center', label: t('studio.alignCenter') },
            { value: 'end', label: t('studio.alignEnd') },
          ]}
        />
        <ChoiceField
          label={t('appearance.font')}
          value={block.heading.font}
          onChange={(font) => style({ font })}
          options={[
            { value: 'inherit', label: t('studio.inheritFont') },
            { value: 'expressive', label: 'Bricolage Grotesque' },
            { value: 'humanist', label: 'Hanken Grotesk' },
          ]}
        />
        <ChoiceField
          label={t('studio.headingSize')}
          value={block.heading.size}
          onChange={(size) => style({ size })}
          options={[
            { value: 'compact', label: t('studio.sizeCompact') },
            { value: 'default', label: t('studio.sizeDefault') },
            { value: 'large', label: t('studio.sizeLarge') },
          ]}
        />
        <div className="institution-field">
          <label htmlFor={id + '-color'}>{t('studio.headingColor')}</label>
          <div className="appearance-color-inputs">
            <input
              type="color"
              aria-label={t('studio.headingColorPicker')}
              value={
                /^#[0-9a-f]{6}$/i.test(block.heading.color ?? '') ? block.heading.color! : '#252525'
              }
              onChange={(event) => style({ color: event.target.value })}
            />
            <input
              id={id + '-color'}
              value={block.heading.color ?? ''}
              maxLength={7}
              placeholder="#252525"
              spellCheck={false}
              aria-describedby={id + '-contrast'}
              onChange={(event) =>
                style({ color: event.target.value === '' ? null : event.target.value })
              }
            />
          </div>
          <p className="field-help" id={id + '-contrast'}>
            {t('studio.headingContrast')}
          </p>
          <button
            className="institution-refresh"
            type="button"
            onClick={() => style({ color: null })}
          >
            {t('studio.inheritColor')}
          </button>
        </div>
      </details>
      <button
        type="button"
        className="institution-refresh"
        onClick={() => {
          const next = accessPageOf(page);
          if (element === 'welcome') next.welcome = accessPageOf(defaultAccessPage).welcome;
          else next.login = accessPageOf(defaultAccessPage).login;
          onChange(next);
        }}
      >
        {t('studio.resetElement')}
      </button>
    </div>
  );
}
