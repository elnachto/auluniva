export type ContentFormat = 'plain' | 'html';

export function isContentFormat(value: unknown): value is ContentFormat | undefined {
  return value === undefined || value === 'plain' || value === 'html';
}

export function editorHtml(value: string, format?: ContentFormat): string {
  if (format === 'html') return value;
  if (!value.trim()) return '';
  const escaped = value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return escaped
    .split(/\r?\n/)
    .map((line) => `<p>${line}</p>`)
    .join('');
}

export function safeEditorUrl(value: string, image = false): boolean {
  try {
    const url = new URL(value);
    return (image ? ['https:'] : ['https:', 'http:', 'mailto:']).includes(url.protocol);
  } catch {
    return false;
  }
}
