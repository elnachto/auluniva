'use client';
import { useEffect, useId, useRef } from 'react';
import {
  accessPageOf,
  accessCompositionOf,
  type AccessPage,
  type AccessComposition,
  type WelcomePiece,
} from '@auluniva/appearance/studio-document';
import { useLocale } from '../i18n/locale-provider';
import { languageNames, locales, translate, type Locale, type MessageKey } from '../i18n/catalog';
import { ChoiceField } from './ui/choice-field';
import { ReorderList } from './ui/reorder-list';

export function AccessCompositionEditor({
  page,
  language,
  onLanguage,
  onChange,
  disabled,
}: {
  page: AccessPage;
  language: Locale;
  onLanguage: (value: Locale) => void;
  onChange: (page: AccessPage) => void;
  disabled: boolean;
}) {
  const { t } = useLocale();
  const id = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const textInputs = useRef(new Map<string, HTMLTextAreaElement>());
  const newText = useRef<string | null>(null);
  const composition = accessCompositionOf(page.composition);
  const customCount = composition.welcome.filter((piece) => 'text' in piece).length;
  useEffect(() => {
    if (newText.current) {
      textInputs.current.get(newText.current)?.focus();
      newText.current = null;
    }
  }, [composition.welcome]);
  function change(patch: Partial<AccessComposition>) {
    const next = accessPageOf(page);
    next.composition = { ...composition, ...patch };
    onChange(next);
  }
  const names: Record<string, MessageKey> = {
    title: 'studio.titleText',
    description: 'studio.descriptionText',
    artwork: 'studio.artwork',
    note: 'studio.noteText',
  };
  const name = (piece: WelcomePiece) =>
    'text' in piece
      ? t('studio.extraTextName', {
          number:
            composition.welcome
              .filter((item) => 'text' in item)
              .findIndex((item) => item.id === piece.id) + 1,
        })
      : t(names[piece.id]);
  function update(id: string, patch: Partial<WelcomePiece>) {
    change({
      welcome: composition.welcome.map((piece) =>
        piece.id === id ? ({ ...piece, ...patch } as WelcomePiece) : piece,
      ),
    });
  }
  return (
    <div className="studio-composition-editor">
      <ChoiceField
        label={t('studio.pageLayout')}
        value={composition.layout}
        onChange={(layout) => change({ layout })}
        options={[
          {
            value: 'columns',
            label: t('studio.columns'),
            preview: (
              <span className="studio-layout-diagram" data-layout="columns">
                <i />
                <i />
              </span>
            ),
          },
          {
            value: 'stacked',
            label: t('studio.stacked'),
            preview: (
              <span className="studio-layout-diagram" data-layout="stacked">
                <i />
                <i />
              </span>
            ),
          },
        ]}
      />
      <p className="field-help">{t('studio.reorderHelp')}</p>
      <ReorderList
        label={t('studio.mainBlocks')}
        items={composition.order.map((id) => ({ id }))}
        name={(item) => t(item.id === 'welcome' ? 'studio.welcomeElement' : 'studio.loginElement')}
        onChange={(items) => change({ order: items.map((item) => item.id) })}
        disabled={disabled}
      />
      <label className="studio-block-toggle">
        <input
          type="checkbox"
          checked={composition.loginDescription}
          onChange={(event) => change({ loginDescription: event.target.checked })}
        />
        {t('studio.showLoginIntro')}
      </label>
      <label className="studio-block-toggle">
        <input
          type="checkbox"
          checked={composition.compactMobile}
          onChange={(event) => change({ compactMobile: event.target.checked })}
        />
        {t('studio.compactMobile')}
      </label>
      <p className="field-help">{t('studio.compactMobileHelp')}</p>
      <details className="studio-composition-details">
        <summary>{t('studio.welcomeBlocks')}</summary>
        <ChoiceField
          label={t('studio.contentLanguage')}
          value={language}
          onChange={onLanguage}
          options={locales.map((value) => ({ value, label: languageNames[value] }))}
        />
        <ReorderList
          label={t('studio.welcomeBlocks')}
          items={composition.welcome}
          name={name}
          disabled={disabled}
          onChange={(welcome) => change({ welcome })}
          render={(piece) => (
            <>
              {piece.id === 'title' ? (
                <p className="field-help">{t('studio.requiredHeading')}</p>
              ) : (
                <label className="studio-block-toggle">
                  <input
                    type="checkbox"
                    checked={piece.visible}
                    onChange={(event) => update(piece.id, { visible: event.target.checked })}
                    aria-label={t('studio.showBlock', { name: name(piece) })}
                  />
                  {t('studio.visibleBlock')}
                </label>
              )}
              {'text' in piece && (
                <>
                  <div className="institution-field">
                    <label htmlFor={id + piece.id}>{t('studio.extraText')}</label>
                    <textarea
                      ref={(node) => {
                        if (node) textInputs.current.set(piece.id, node);
                        else textInputs.current.delete(piece.id);
                      }}
                      id={id + piece.id}
                      rows={3}
                      maxLength={1200}
                      value={piece.text[language] ?? ''}
                      onChange={(event) =>
                        update(piece.id, {
                          text: {
                            ...piece.text,
                            [language]: event.target.value === '' ? null : event.target.value,
                          },
                        })
                      }
                    />
                    <p className="field-help">{t('studio.emptyBlockLanguage')}</p>
                  </div>
                  <button
                    type="button"
                    className="institution-refresh"
                    onClick={() => {
                      change({
                        welcome: composition.welcome.filter((item) => item.id !== piece.id),
                      });
                      addButton.current?.focus();
                    }}
                  >
                    {t('studio.removeText')}
                  </button>
                </>
              )}
            </>
          )}
        />
        <button
          ref={addButton}
          type="button"
          className="institution-refresh"
          disabled={customCount >= 4}
          onClick={() => {
            const blockId = `text-${crypto.randomUUID()}` as const;
            newText.current = blockId;
            change({
              welcome: [
                ...composition.welcome,
                {
                  id: blockId,
                  visible: true,
                  text: { es: null, en: null, [language]: translate(language, 'studio.newText') },
                },
              ],
            });
          }}
        >
          {t('studio.addText')}
        </button>
        <p className="field-help">{t('studio.textBlockLimit')}</p>
      </details>
      <button
        type="button"
        className="institution-refresh"
        onClick={() => change(accessCompositionOf())}
      >
        {t('studio.resetComposition')}
      </button>
    </div>
  );
}
