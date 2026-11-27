import type { es } from './es.ts';
import { academico } from './features/academico.en.ts';
import { gestion } from './features/gestion.en.ts';
import { estudiantes } from './features/estudiantes.en.ts';
import { inicio } from './features/inicio.en.ts';
import { notas } from './features/notas.en.ts';
import { comun } from './features/comun.en.ts';
import { aula } from './features/aula.en.ts';
import { estudiante } from './features/estudiante.en.ts';
import { admin } from './features/admin.en.ts';
import { archivos } from './features/archivos.en.ts';
import { cuestionarios } from './features/cuestionarios.en.ts';
import { calificaciones } from './features/calificaciones.en.ts';
import { foros } from './features/foros.en.ts';
import { calendario } from './features/calendario.en.ts';

export const en: Record<keyof typeof es, string> = {
  ...academico,
  ...gestion,
  ...estudiantes,
  ...inicio,
  ...notas,
  ...comun,
  ...aula,
  ...estudiante,
  ...admin,
  ...archivos,
  ...cuestionarios,
  ...calificaciones,
  ...foros,
  ...calendario,
};
