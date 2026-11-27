import type { Metadata } from 'next';
import { CalendarView } from '../../../components/calendar-view';
import { translate } from '../../../i18n/catalog';
import { requestLocale } from '../../../i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'calendar.title'),
    robots: { index: false, follow: false },
  };
}

export default function StudentCalendarPage() {
  return <CalendarView role="student" />;
}
