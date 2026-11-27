// Registered presentation blocks. This document never grants academic authority.
export const courseSectionKeys = Object.freeze([
  'overview',
  'announcements',
  'units',
  'assignments',
]);
export function initialCourseLayout() {
  return {
    schemaVersion: 1,
    blocks: courseSectionKeys.map((key) => ({ key, label: '', enabled: true })),
    unitView: 'cards',
  };
}
export function validCourseLayout(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (
    Object.keys(value).some((k) => !['schemaVersion', 'blocks', 'unitView'].includes(k)) ||
    value.schemaVersion !== 1 ||
    !['list', 'cards'].includes(value.unitView) ||
    !Array.isArray(value.blocks) ||
    value.blocks.length !== courseSectionKeys.length
  )
    return false;
  const keys = new Set();
  let enabled = 0;
  for (const b of value.blocks) {
    if (
      !b ||
      typeof b !== 'object' ||
      Array.isArray(b) ||
      Object.keys(b).some((k) => !['key', 'label', 'enabled'].includes(k)) ||
      !courseSectionKeys.includes(b.key) ||
      keys.has(b.key) ||
      typeof b.enabled !== 'boolean' ||
      typeof b.label !== 'string' ||
      b.label.length > 60 ||
      b.label !== b.label.trim() ||
      /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(b.label)
    )
      return false;
    keys.add(b.key);
    if (b.enabled) enabled++;
  }
  return enabled > 0;
}
