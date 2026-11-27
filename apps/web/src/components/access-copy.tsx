'use client';
import type { CSSProperties } from 'react';
import { defaults, themeTokens } from '@auluniva/appearance';
import {
  accessPageOf,
  type AccessElement,
  type AccessPage,
} from '@auluniva/appearance/studio-document';
import { useAppearance } from './appearance-provider';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';

const originals: Record<AccessElement, { title: MessageKey; description: MessageKey }> = {
  welcome: { title: 'access.title', description: 'access.intro' },
  login: { title: 'account.loginTitle', description: 'account.loginIntro' },
};
export function useAccessPage(override?: AccessPage) {
  const { saved } = useAppearance();
  return accessPageOf(override ?? saved.accessPage);
}
export function useAccessCopy(element: AccessElement, override?: AccessPage) {
  const { t, locale } = useLocale();
  const page = useAccessPage(override);
  const block = page[element];
  const style: CSSProperties = {
    color: block.heading.color ?? undefined,
    textAlign: block.heading.align ?? 'start',
    fontFamily:
      block.heading.font === 'inherit'
        ? undefined
        : themeTokens({ ...defaults, headingFont: block.heading.font })['--font-heading'],
  };
  const Heading: 'h1' | 'h2' = page.composition!.order[0] === element ? 'h1' : 'h2';
  return {
    Heading,
    page,
    locale,
    title: block.title[locale] ?? t(originals[element].title),
    description: block.description[locale] ?? t(originals[element].description),
    note: page.welcome.note[locale] ?? t('access.welcomeNote'),
    size: block.heading.size,
    style,
  };
}
