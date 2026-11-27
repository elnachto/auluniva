import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { QuizRunner } from '../../../../../../components/quiz-runner';
import { translate } from '../../../../../../i18n/catalog';
import { requestLocale } from '../../../../../../i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'quiz.title'),
    robots: { index: false, follow: false },
  };
}

export default async function StudentQuizPage({
  params,
}: {
  params: Promise<{ id: string; quizId: string }>;
}) {
  const { id, quizId } = await params;
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  if (!uuid.test(id) || !uuid.test(quizId)) notFound();
  return <QuizRunner courseId={id} quizId={quizId} />;
}
