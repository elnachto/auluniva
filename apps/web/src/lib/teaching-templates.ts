export const TEACHING_CAPABILITIES = [
  'course:read',
  'course:update',
  'announcement:manage',
  'assignment:manage',
  'course:structure',
  'submission:review',
  'submission:feedback',
  'submission:grade',
  'quiz:manage',
  'quiz:grade',
] as const;
export type TeachingCapability = (typeof TEACHING_CAPABILITIES)[number];
export type TeachingTemplate = 'holder' | 'assistant' | 'reader';
export const TEACHING_TEMPLATES: Record<TeachingTemplate, readonly TeachingCapability[]> = {
  holder: TEACHING_CAPABILITIES,
  assistant: [
    'course:read',
    'announcement:manage',
    'submission:review',
    'submission:feedback',
    'submission:grade',
    'quiz:grade',
  ],
  reader: ['course:read'],
};
const reviewDependent: TeachingCapability[] = ['submission:feedback', 'submission:grade'];

export function isTeachingCapability(value: unknown): value is TeachingCapability {
  return (TEACHING_CAPABILITIES as readonly unknown[]).includes(value);
}
export function normalizeCapabilities(values: Iterable<string>): TeachingCapability[] {
  const set = new Set<TeachingCapability>(['course:read']);
  for (const value of values) if (isTeachingCapability(value)) set.add(value);
  if (!set.has('submission:review')) reviewDependent.forEach((c) => set.delete(c));
  return TEACHING_CAPABILITIES.filter((c) => set.has(c));
}
export function toggleCapability(
  current: readonly TeachingCapability[],
  capability: TeachingCapability,
  on: boolean,
): TeachingCapability[] {
  if (capability === 'course:read') return normalizeCapabilities(current);
  const next = new Set(current);
  if (on) next.add(capability);
  else next.delete(capability);
  if (on && reviewDependent.includes(capability)) next.add('submission:review');
  return normalizeCapabilities(next);
}
export function templateOf(values: readonly string[]): TeachingTemplate | null {
  const normalized = normalizeCapabilities(values);
  for (const [name, caps] of Object.entries(TEACHING_TEMPLATES))
    if (caps.length === normalized.length && caps.every((c) => normalized.includes(c)))
      return name as TeachingTemplate;
  return null;
}
