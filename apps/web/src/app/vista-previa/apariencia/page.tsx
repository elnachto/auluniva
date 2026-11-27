import type { Metadata } from 'next';
import { StudioCanvas } from '../../../components/studio-preview';
import { LocaleProvider } from '../../../i18n/locale-provider';
import { requestAppearance } from '../../../lib/appearance-server';
import { isLocale } from '../../../i18n/catalog';
import { requestLocale } from '../../../i18n/server';

export const metadata: Metadata = {
  title: 'Auluniva Studio',
  robots: { index: false, follow: false },
};
export default async function PreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ language?: string }>;
}) {
  const query = await searchParams;
  const locale = isLocale(query.language) ? query.language : await requestLocale();
  const appearance = await requestAppearance();
  return (
    <LocaleProvider initialLocale={locale}>
      <StudioCanvas initial={appearance.appearance} />
    </LocaleProvider>
  );
}
