import { academico } from './features/academico.es.ts';
import { gestion } from './features/gestion.es.ts';
import { estudiantes } from './features/estudiantes.es.ts';
import { inicio } from './features/inicio.es.ts';
import { notas } from './features/notas.es.ts';
import { comun } from './features/comun.es.ts';
import { aula } from './features/aula.es.ts';
import { estudiante } from './features/estudiante.es.ts';
import { admin } from './features/admin.es.ts';
import { archivos } from './features/archivos.es.ts';
import { cuestionarios } from './features/cuestionarios.es.ts';
import { calificaciones } from './features/calificaciones.es.ts';
import { foros } from './features/foros.es.ts';
import { calendario } from './features/calendario.es.ts';

export const es = {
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
} as const;
