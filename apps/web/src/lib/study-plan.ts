export interface PlanSubject {
  code: string;
  name: string;
  semester: number | null;
}
export interface PlanCareer {
  name: string;
  subjects: PlanSubject[];
  skipped: number;
}
export type PlanError = 'json' | 'shape' | 'empty';
const codePattern = /^[a-z0-9][a-z0-9_-]{1,39}$/;
const unsafe = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;

function subject(raw: unknown): PlanSubject | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.codigo !== 'string' || typeof r.nombre !== 'string') return null;
  const code = r.codigo.trim().toLowerCase();
  const name = r.nombre.trim();
  if (!codePattern.test(code) || name.length < 2 || name.length > 160 || unsafe.test(name))
    return null;
  const semester =
    Number.isSafeInteger(r.semestre) && (r.semestre as number) > 0 ? (r.semestre as number) : null;
  return { code, name, semester };
}

export function parseStudyPlan(text: string): { careers: PlanCareer[] } | { error: PlanError } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: 'json' };
  }
  const list = (data as { carreras?: unknown } | null)?.carreras;
  if (!Array.isArray(list)) return { error: 'shape' };
  const careers: PlanCareer[] = [];
  for (const raw of list) {
    const r = raw as { carrera?: unknown; courses?: unknown } | null;
    if (!r || typeof r.carrera !== 'string' || !Array.isArray(r.courses)) continue;
    const subjects = r.courses.map(subject);
    const valid = subjects.filter((s): s is PlanSubject => s !== null);
    careers.push({
      name: r.carrera.trim().slice(0, 160),
      subjects: valid,
      skipped: subjects.length - valid.length,
    });
  }
  if (!careers.length) return { error: 'empty' };
  return { careers: careers.sort((a, b) => a.name.localeCompare(b.name, 'es')) };
}

export function planRows(
  career: PlanCareer,
  describe: (career: string, semester: number | null) => string,
) {
  return [...career.subjects]
    .sort((a, b) => (a.semester ?? 99) - (b.semester ?? 99) || a.code.localeCompare(b.code))
    .map((s) => ({
      code: s.code,
      name: s.name,
      description: describe(career.name, s.semester).slice(0, 4000),
    }));
}
