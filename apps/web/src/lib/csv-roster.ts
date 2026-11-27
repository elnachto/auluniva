export const ROSTER_LIMIT = 200;
export interface RosterRow {
  line: number;
  name: string;
  email: string;
}
export type RosterParseError = 'empty' | 'columns' | 'tooMany';
export type RosterParse =
  | { rows: RosterRow[]; error: null }
  | { rows: []; error: RosterParseError };

const nameHeaders = ['nombre', 'name', 'nombre completo', 'full name', 'estudiante', 'docente'];
const emailHeaders = [
  'correo',
  'email',
  'e-mail',
  'correo electrónico',
  'correo electronico',
  'mail',
];

export function splitCsvLine(line: string, separator: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (char === separator) {
      cells.push(cell.trim());
      cell = '';
    } else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}
function detectSeparator(line: string) {
  const counts = [';', ',', '\t'].map((s) => [s, splitCsvLine(line, s).length] as const);
  return counts.sort((a, b) => b[1] - a[1])[0][0];
}
const looksLikeEmail = (value: string) => /@/.test(value);

export function parseRosterCsv(text: string): RosterParse {
  const lines = text
    .replace(/^\ufeff/, '')
    .split(/\r\n|\n|\r/)
    .map((line, index) => ({ line: index + 1, text: line }))
    .filter((l) => l.text.trim() !== '');
  if (!lines.length) return { rows: [], error: 'empty' };
  const separator = detectSeparator(lines[0].text);
  const header = splitCsvLine(lines[0].text, separator).map((h) => h.toLowerCase());
  let nameAt = header.findIndex((h) => nameHeaders.includes(h));
  let emailAt = header.findIndex((h) => emailHeaders.includes(h));
  let body = lines.slice(1);
  if (nameAt < 0 || emailAt < 0) {
    const first = splitCsvLine(lines[0].text, separator);
    emailAt = first.findIndex(looksLikeEmail);
    if (emailAt < 0 || first.length < 2) return { rows: [], error: 'columns' };
    nameAt = emailAt === 0 ? 1 : 0;
    body = lines;
  }
  if (!body.length) return { rows: [], error: 'empty' };
  if (body.length > ROSTER_LIMIT) return { rows: [], error: 'tooMany' };
  return {
    error: null,
    rows: body.map((l) => {
      const cells = splitCsvLine(l.text, separator);
      return { line: l.line, name: cells[nameAt] ?? '', email: cells[emailAt] ?? '' };
    }),
  };
}
export function parseEmailList(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[\s,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}
