import { BadRequestException } from '@nestjs/common';
import { parseCourseId } from '../courses/course.input.js';

export const reviewStates = ['submitted', 'late', 'missing', 'graded'] as const;
export type ReviewState = (typeof reviewStates)[number];
export interface RosterQuery {
  after: string | null;
  q: string;
  state: ReviewState | null;
}

export function rosterQuery(value: Record<string, unknown>): RosterQuery {
  if (Object.keys(value).some((key) => !['after', 'q', 'state'].includes(key)))
    throw new BadRequestException();
  const q = value.q ?? '';
  const state = value.state ?? '';
  if (
    typeof q !== 'string' ||
    q.length > 100 ||
    /[\u0000-\u001f\u007f-\u009f]/u.test(q) ||
    typeof state !== 'string' ||
    (state !== '' && !reviewStates.includes(state as ReviewState))
  )
    throw new BadRequestException();
  return {
    q: q.trim(),
    state: state === '' ? null : (state as ReviewState),
    after: value.after === undefined ? null : parseCourseId(value.after),
  };
}
