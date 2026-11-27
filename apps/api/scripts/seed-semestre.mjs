import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Client } from 'pg';

const ENV_PATH = fileURLToPath(new URL('../.env.migration', import.meta.url));
const TZ = 'America/La_Paz';

const ALL_TEACHER_CAPS = [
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
];

function boIso(dateStr, timeStr = '23:59') {
  return new Date(`${dateStr}T${timeStr}:00-04:00`).toISOString();
}

function addHoursIso(iso, hours) {
  return new Date(Date.parse(iso) + hours * 3_600_000).toISOString();
}

const DEFAULT_REF_URL = 'https://auluniva.org/documentacion';

const SEMESTER_COURSES = [
  {
    sigla: 'MAT-361',
    code: 'mat-361',
    name: 'Análisis de Algoritmos',
    description: 'Semestre 2-2026 · Paralelo 1 · Ciencias Básicas (MAT-361).',
    weights: { assignments: 60, quizzes: 40 },
    generalAssignments: [
      {
        title: 'Objetivos del Módulo',
        instructions: 'Actividad introductoria de análisis de objetivos y expectativas del módulo.',
        dueDate: '2026-08-03',
        dueTime: '14:00',
      },
    ],
    generalMaterials: [
      { title: 'Acceso al Google Drive de la Asignatura', url: DEFAULT_REF_URL },
      { title: 'Plan de Asignatura', url: DEFAULT_REF_URL },
      { title: 'Lista del Curso', url: DEFAULT_REF_URL },
      { title: 'Análisis de Algoritmos Maria del Carmen Gómez', url: DEFAULT_REF_URL },
      { title: 'Análisis de Algoritmos Joel Ayala', url: DEFAULT_REF_URL },
      { title: 'Evaluación Diagnóstica', url: DEFAULT_REF_URL },
    ],
    units: [
      { title: 'Evaluación Diagnóstica', content: 'Diagnóstico inicial de fundamentos matemáticos y algorítmicos.' },
      { title: 'Unidad de Aprendizaje 1', content: 'Complejidad temporal, notación asintótica y recurrencias.' },
      { title: 'Unidad de Aprendizaje 2', content: 'Divide y vencerás, ordenamiento y análisis promedio.' },
      { title: 'Unidad de Aprendizaje 3', content: 'Programación dinámica y algoritmos voraces.' },
      { title: 'Unidad de Aprendizaje 4', content: 'Grafos, búsqueda y clases de complejidad P y NP.' },
    ],
  },
  {
    sigla: 'CFI-401',
    code: 'cfi-401',
    name: 'Uso Académico de la Inteligencia Artificial',
    description: 'Semestre 2-2026 · Paralelo 1 · Cursos de Formación Integral (CFI-401).',
    weights: { assignments: 20, quizzes: 80 },
    generalAssignments: [],
    generalMaterials: [],
    units: [
      {
        title: 'Unidad 1: Qué es la IA Generativa y la Tradicional',
        content: 'Diferencias conceptuales entre modelos predictivos clásicos y modelos generativos.',
        materials: [
          { title: 'UNIDAD 1. QUÉ ES LA IA GENERATIVA Y LA TRADICIONAL', url: DEFAULT_REF_URL },
        ],
        quizzes: [
          {
            title: 'Cuestionario 1',
            instructions: 'Preguntas de ejemplo sobre fundamentos de IA tradicional y generativa.',
            openAt: boIso('2026-08-10', '08:00'),
            closeAt: boIso('2026-12-15', '23:59'),
            questions: [
              {
                kind: 'single_choice',
                prompt: '¿Qué caracteriza principalmente a un modelo de IA generativa frente a un clasificador tradicional?',
                pointsUnits: 4000,
                options: [
                  { id: 'opt-1', label: 'Solo etiqueta registros existentes en categorías fijas' },
                  { id: 'opt-2', label: 'Produce contenido nuevo a partir de patrones aprendidos' },
                  { id: 'opt-3', label: 'No utiliza datos de entrenamiento' },
                ],
                answerKey: { optionIds: ['opt-2'] },
              },
              {
                kind: 'true_false',
                prompt: 'Los modelos de lenguaje grandes predicen secuencias de tokens en función del contexto previo.',
                pointsUnits: 3000,
                options: [],
                answerKey: { booleanValue: true },
              },
              {
                kind: 'short_answer',
                prompt: '¿Qué unidad mínima de texto procesan habitualmente los modelos de lenguaje?',
                pointsUnits: 3000,
                options: [],
                answerKey: { acceptedTexts: ['token', 'tokens'] },
              },
            ],
          },
        ],
      },
      {
        title: 'Unidad 2: Aplicaciones de la IA Generativa y Limitaciones',
        content: 'Casos de uso académicos, alucinaciones y verificación de fuentes.',
        materials: [
          { title: 'UNIDAD 2. APLICACIONES DE IA GENERATIVA Y LIMITACIONES', url: DEFAULT_REF_URL },
        ],
        quizzes: [
          {
            title: 'Cuestionario 2',
            instructions: 'Preguntas de ejemplo sobre aplicaciones académicas y limitaciones de la IA generativa.',
            openAt: boIso('2026-08-24', '08:00'),
            closeAt: boIso('2026-12-15', '23:59'),
            questions: [
              {
                kind: 'single_choice',
                prompt: '¿Qué significa el fenómeno de alucinación en un modelo generativo?',
                pointsUnits: 4000,
                options: [
                  { id: 'opt-1', label: 'Generar afirmaciones plausibles pero incorrectas o inventadas' },
                  { id: 'opt-2', label: 'Aumentar automáticamente la velocidad de respuesta' },
                  { id: 'opt-3', label: 'Traducir un documento a otro idioma' },
                ],
                answerKey: { optionIds: ['opt-1'] },
              },
              {
                kind: 'true_false',
                prompt: 'Toda referencia bibliográfica sugerida por una IA debe comprobarse en fuentes primarias.',
                pointsUnits: 3000,
                options: [],
                answerKey: { booleanValue: true },
              },
              {
                kind: 'essay',
                prompt: 'Describe un caso donde la IA generativa apoye tu estudio sin sustituir tu criterio crítico.',
                pointsUnits: 3000,
                options: [],
                answerKey: {},
              },
            ],
          },
        ],
      },
      {
        title: 'Unidad 3: Herramientas Basadas en Inteligencia Artificial Generativa',
        content: 'Asistentes de texto, apoyo a lectura científica y síntesis estructurada.',
        materials: [
          { title: 'UNIDAD 3. HERRAMIENTAS DE IA GENERATIVA', url: DEFAULT_REF_URL },
        ],
        quizzes: [
          {
            title: 'Cuestionario 3',
            instructions: 'Preguntas de ejemplo sobre selección y uso responsable de herramientas generativas.',
            openAt: boIso('2026-09-14', '08:00'),
            closeAt: boIso('2026-12-15', '23:59'),
            questions: [
              {
                kind: 'multiple_choice',
                prompt: 'Selecciona buenas prácticas al trabajar con herramientas de IA en un trabajo académico:',
                pointsUnits: 4000,
                options: [
                  { id: 'opt-1', label: 'Proveer contexto claro y restricciones explícitas' },
                  { id: 'opt-2', label: 'Revisar y contrastar la salida con la bibliografía del curso' },
                  { id: 'opt-3', label: 'Entregar el texto generado sin leerlo' },
                ],
                answerKey: { optionIds: ['opt-1', 'opt-2'] },
              },
              {
                kind: 'true_false',
                prompt: 'Evitar subir datos personales o confidenciales protege la privacidad al usar servicios externos.',
                pointsUnits: 3000,
                options: [],
                answerKey: { booleanValue: true },
              },
              {
                kind: 'short_answer',
                prompt: '¿Cómo se denomina habitualmente a la instrucción estructurada que se entrega a un modelo generativo?',
                pointsUnits: 3000,
                options: [],
                answerKey: { acceptedTexts: ['prompt', 'prompts'] },
              },
            ],
          },
        ],
      },
      {
        title: 'Unidad 4: Inteligencia Artificial Responsable',
        content: 'Ética académica, citación transparente, sesgos y autoría intelectual.',
        materials: [
          { title: 'UNIDAD 4. INTELIGENCIA ARTIFICIAL RESPONSABLE', url: DEFAULT_REF_URL },
        ],
        quizzes: [
          {
            title: 'Cuestionario 4',
            instructions: 'Preguntas de ejemplo sobre ética, sesgos y transparencia académica.',
            openAt: boIso('2026-10-05', '08:00'),
            closeAt: boIso('2026-12-15', '23:59'),
            questions: [
              {
                kind: 'single_choice',
                prompt: '¿Por qué pueden aparecer sesgos en las respuestas de un modelo de IA?',
                pointsUnits: 4000,
                options: [
                  { id: 'opt-1', label: 'Porque los datos históricos de entrenamiento pueden reflejar desequilibrios' },
                  { id: 'opt-2', label: 'Porque los navegadores web alteran el resultado' },
                  { id: 'opt-3', label: 'Porque los modelos nunca usan texto en español' },
                ],
                answerKey: { optionIds: ['opt-1'] },
              },
              {
                kind: 'true_false',
                prompt: 'Declarar cuándo y cómo se utilizó apoyo de IA forma parte de la integridad académica.',
                pointsUnits: 3000,
                options: [],
                answerKey: { booleanValue: true },
              },
              {
                kind: 'essay',
                prompt: 'Explica brevemente qué criterios aplicarías para citar asistencia de IA en un informe universitario.',
                pointsUnits: 3000,
                options: [],
                answerKey: {},
              },
            ],
          },
        ],
      },
      {
        title: 'Unidad 5: Técnicas Avanzadas de IA Generativa',
        content: 'Iteración guiada, descomposición de tareas y evaluación de resultados.',
        materials: [
          { title: 'UNIDAD 5. TÉCNICAS AVANZADAS DE INTELIGENCIA ARTIFICIAL GENERATIVA', url: DEFAULT_REF_URL },
          { title: 'Conclusiones', url: DEFAULT_REF_URL },
        ],
        quizzes: [
          {
            title: 'Cuestionario 5',
            instructions: 'Preguntas de ejemplo sobre técnicas avanzadas de interacción y verificación.',
            openAt: boIso('2026-10-26', '08:00'),
            closeAt: boIso('2026-12-15', '23:59'),
            questions: [
              {
                kind: 'single_choice',
                prompt: '¿Qué técnica mejora la precisión al solicitar tareas complejas a un modelo?',
                pointsUnits: 4000,
                options: [
                  { id: 'opt-1', label: 'Dividir el problema en pasos verificables y dar ejemplos' },
                  { id: 'opt-2', label: 'Omitir el formato esperado y el criterio de evaluación' },
                  { id: 'opt-3', label: 'Usar instrucciones ambiguas de una sola palabra' },
                ],
                answerKey: { optionIds: ['opt-1'] },
              },
              {
                kind: 'true_false',
                prompt: 'La generación aumentada por recuperación (RAG) fundamenta respuestas en documentos concretos.',
                pointsUnits: 3000,
                options: [],
                answerKey: { booleanValue: true },
              },
              {
                kind: 'short_answer',
                prompt: 'Sigla en inglés de la técnica que combina búsqueda documental con generación de texto:',
                pointsUnits: 3000,
                options: [],
                answerKey: { acceptedTexts: ['rag'] },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    sigla: 'IND-260',
    code: 'ind-260',
    name: 'Metodología de la Investigación',
    description: 'Semestre 2-2026 · Paralelo 2 · Ingeniería Industrial (IND-260).',
    weights: { assignments: 70, quizzes: 30 },
    generalAssignments: [],
    generalMaterials: [],
    units: [
      {
        title: 'Unidad de Aprendizaje 1. El método científico',
        content: 'Método científico, formulación del título, revisión de literatura y citas.',
        materials: [
          { title: 'Diapositivas unidades 1 y 2', url: DEFAULT_REF_URL },
          { title: 'SEMANA 1: El método científico — Recursos', url: DEFAULT_REF_URL },
          { title: 'SEMANA 2: El Título — Revisión de literatura', url: DEFAULT_REF_URL },
          { title: 'SEMANA 3: La introducción — Cómo redactar un artículo científico', url: DEFAULT_REF_URL },
          { title: 'SEMANA 4: Taller Citas y referencias — Sesión recursos biblioteca UCB', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Unidad de Aprendizaje 2',
        content: 'Justificación, identificación de vacíos de investigación e historia de la ciencia.',
        materials: [
          { title: 'SEMANA 5: Justificación e identificación de vacíos', url: DEFAULT_REF_URL },
          { title: 'SEMANA 6 y 7 — Recursos', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Unidad de Aprendizaje 3',
        content: 'Estadística aplicada al método científico, distribución normal y pruebas de hipótesis.',
        assignments: [
          {
            title: 'Enlace plato típico',
            instructions: 'Comparte el enlace de tu trabajo práctico siguiendo el formato indicado en clase.',
            dueDate: '2026-10-06',
            dueTime: '00:00',
          },
        ],
        materials: [
          { title: 'Diapositivas semana 9 y Diapositivas semana 10', url: DEFAULT_REF_URL },
          { title: 'SEMANA 10 — Estadísticas y el método científico', url: DEFAULT_REF_URL },
          { title: 'SEMANA 11 — Distribución normal', url: DEFAULT_REF_URL },
          { title: 'SEMANA 12 — Pruebas de hipótesis', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Unidad de Aprendizaje 4',
        content: 'Conflictos de interés, autoría y ética en la publicación científica.',
        materials: [
          { title: 'SEMANA 14 — Conflictos de interés', url: DEFAULT_REF_URL },
          { title: 'SEMANA 15: Autoría — Autoría y ética en el proceso de publicación', url: DEFAULT_REF_URL },
        ],
      },
    ],
  },
  {
    sigla: 'SIS-215',
    code: 'sis-215',
    name: 'Tecnologías Web II',
    description:
      'Semestre 2-2026 · Paralelo 1 · Ingeniería de Sistemas (SIS-215) · Docente: Ing. Miguel Ángel Pacheco Arteaga.',
    weights: { assignments: 70, quizzes: 30 },
    generalAssignments: [],
    generalMaterials: [
      { title: 'Presentacion de la asignatura', url: DEFAULT_REF_URL },
      { title: 'Diagnostico inicial de la materia', url: DEFAULT_REF_URL },
      { title: 'Guía de Tecnologias Web II', url: DEFAULT_REF_URL },
      { title: 'Plan de Asignatura', url: DEFAULT_REF_URL },
    ],
    units: [
      {
        title: 'Software de la asignatura',
        content: 'Herramientas de desarrollo local para backend, contenedores y pruebas de API.',
        materials: [
          { title: 'Visual Studio Code', url: 'https://code.visualstudio.com/' },
          { title: 'NVM', url: 'https://github.com/nvm-sh/nvm' },
          { title: 'Node.js LTS', url: 'https://nodejs.org/' },
          { title: 'Git', url: 'https://git-scm.com/' },
          { title: 'GitHub Desktop', url: 'https://desktop.github.com/' },
          { title: 'Docker Desktop', url: 'https://www.docker.com/products/docker-desktop/' },
          { title: 'Bruno', url: 'https://www.usebruno.com/' },
          { title: 'PostgreSQL', url: 'https://www.postgresql.org/' },
          { title: 'Ganache', url: 'https://archive.trufflesuite.com/ganache/' },
        ],
      },
      {
        title: 'Unidad I: Fundamentos de Backend',
        content: 'APIs REST con Express, NestJS, Spring Boot y persistencia relacional en PostgreSQL.',
        assignments: [
          {
            title: 'Tarea 1.1 Mi primer endpoint conectado a datos reales',
            instructions: 'Implementa un endpoint REST conectado a PostgreSQL y adjunta la evidencia de prueba.',
            dueDate: '2026-08-23',
            dueTime: '00:00',
          },
          {
            title: 'Examen Práctico: API REST con Express para Generar Órdenes usando Northwind en PostgreSQL',
            instructions: 'Desarrolla los endpoints transaccionales de órdenes sobre Northwind en PostgreSQL.',
            dueDate: '2026-09-13',
            dueTime: '00:00',
          },
        ],
        materials: [
          { title: 'Sakila Database', url: DEFAULT_REF_URL },
          { title: 'Express Resumen', url: DEFAULT_REF_URL },
          { title: 'PostgreSQL', url: DEFAULT_REF_URL },
          { title: 'Desarrollo Express-ORM', url: DEFAULT_REF_URL },
          { title: 'Api-Express Code', url: DEFAULT_REF_URL },
          { title: 'Arquitectura Backend con Express', url: DEFAULT_REF_URL },
          { title: 'Aplicacion de Arquitectura Avanzada Express PostgreSQL', url: DEFAULT_REF_URL },
          { title: 'Repositorio Arquitectura Clean', url: DEFAULT_REF_URL },
          { title: 'Arquitectura NestJS', url: DEFAULT_REF_URL },
          { title: 'Sakila Nest API', url: DEFAULT_REF_URL },
          { title: 'Spring Boot Java', url: DEFAULT_REF_URL },
          { title: 'Sakila SpringBoot', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Unidad II: Microservicios, Seguridad y Pruebas con Spring Boot y .NET Core',
        content: 'Arquitecturas distribuidas, gRPC, GraphQL, WebSockets, colas y seguridad en APIs.',
        assignments: [
          {
            title: 'Tarea Grupal: Entrega del Capítulo 1 — Marco Referencial (Diagnóstico y Planificación)',
            instructions: 'Entrega del documento del Capítulo 1 del proyecto integrador con alcance y planificación.',
            dueDate: '2026-10-16',
            dueTime: '00:00',
          },
          {
            title: 'Examen Práctico Evaluativo — API Gateway y Microservicio Backend',
            instructions: 'Implementa el enrutamiento desde API Gateway hacia el microservicio backend con pruebas.',
            dueDate: '2026-10-20',
            dueTime: '00:00',
          },
        ],
        materials: [
          { title: 'Arquitecturas API Distribuidas', url: DEFAULT_REF_URL },
          { title: 'Microservicios NestJS', url: DEFAULT_REF_URL },
          { title: 'Tipos de Arquitecturas', url: DEFAULT_REF_URL },
          { title: 'Arquitecturas API Modernas y Abstractas', url: DEFAULT_REF_URL },
          { title: 'Spring Boot', url: DEFAULT_REF_URL },
          { title: 'Servicios WSDL SOAP', url: DEFAULT_REF_URL },
          { title: 'Arquitectura gRPC', url: DEFAULT_REF_URL },
          { title: 'NestJS Microservices', url: DEFAULT_REF_URL },
          { title: 'Arquitectura GraphQL', url: DEFAULT_REF_URL },
          { title: 'WebSockets y SOcket.IO', url: DEFAULT_REF_URL },
          { title: 'Kafka y RabbitMQ', url: DEFAULT_REF_URL },
          { title: 'Perfil Proyecto', url: DEFAULT_REF_URL },
          { title: 'SpringBoot Microservices', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Unidad III: Despliegue, Cloud Computing, CI/CD y Blockchain',
        content: 'Contenedores Docker, despliegue productivo, seguridad en APIs, streaming, MCP y blockchain.',
        materials: [
          { title: 'Blockchain', url: DEFAULT_REF_URL },
          { title: 'Guia Ganache Metamask', url: DEFAULT_REF_URL },
          { title: 'Repositorio NestJS Blockchain', url: DEFAULT_REF_URL },
          { title: 'Despliegue con Docker', url: DEFAULT_REF_URL },
          { title: 'Repositorio Pasarela de Pagos', url: DEFAULT_REF_URL },
          { title: 'E-Commerce y Facturacion', url: DEFAULT_REF_URL },
          { title: 'Seguridad en APIs', url: DEFAULT_REF_URL },
          { title: 'IA, Streaming y Archivos', url: DEFAULT_REF_URL },
          { title: 'Serverless, Busqueda Avanzada y Event-Driven', url: DEFAULT_REF_URL },
          { title: 'Repositorio Aplicacion FullStack', url: DEFAULT_REF_URL },
          { title: 'Desarrollo e Integracion del MCP', url: DEFAULT_REF_URL },
          { title: 'Proyecto Final 3ra Evaluacion - Tecnologías Web II', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Proyecto Integrador',
        content: 'Referencias complementarias para NestJS, Docker, .NET Core y Spring Boot.',
        materials: [
          { title: 'Curso de Nestjs - Framework Backend de Nodejs', url: DEFAULT_REF_URL },
          { title: 'Domina los Microservicios con NestJS: API Gateway, Guards y Auth', url: DEFAULT_REF_URL },
          { title: 'Despligue en Docker de los microservicios', url: DEFAULT_REF_URL },
          { title: 'Despliegue en Docker con Spring Boot', url: DEFAULT_REF_URL },
          { title: 'Desarrollo con NestJS', url: DEFAULT_REF_URL },
        ],
      },
    ],
  },
  {
    sigla: 'SIS-226',
    code: 'sis-226',
    name: 'Sistemas de Soporte a las Decisiones Gerenciales',
    description: 'Semestre 2-2026 · Paralelo 1 · Ingeniería de Sistemas (SIS-226).',
    weights: { assignments: 70, quizzes: 30 },
    generalAssignments: [],
    generalMaterials: [
      { title: 'SIS-226 Sistemas de Soporte a las Decisiones Gerenciales - Plan de Asignatura 2026', url: DEFAULT_REF_URL },
      { title: 'Plan de Asignatura', url: DEFAULT_REF_URL },
      { title: 'Asistencia', url: DEFAULT_REF_URL },
      { title: 'Participación', url: DEFAULT_REF_URL },
    ],
    units: [
      {
        title: 'Unidad 1: Toma de Decisiones Basada en Tecnología',
        content: 'Sistemas TPS, MIS, DSS y ESS aplicados a casos gerenciales.',
        assignments: [
          { title: 'TPS - Mascota', instructions: 'Resuelve el ejercicio práctico de sistema transaccional TPS.', dueDate: '2026-08-13', dueTime: '21:25' },
          { title: 'MIS - Preferencia', instructions: 'Presenta el reporte gerencial de preferencias sobre la base del caso.', dueDate: '2026-08-20', dueTime: '21:00' },
          { title: 'Practica individual o parejas', instructions: 'Entrega el análisis comparativo trabajado en sesión.', dueDate: '2026-08-27', dueTime: '20:30' },
          { title: 'Comparacion colaboradores', instructions: 'Sube tu tabla y conclusiones de comparación de colaboradores.', dueDate: '2026-09-03', dueTime: '19:53' },
        ],
        materials: [
          { title: 'Clase 1', url: DEFAULT_REF_URL },
          { title: 'Practica 1 - TPS', url: DEFAULT_REF_URL },
          { title: 'Clase 2', url: DEFAULT_REF_URL },
          { title: 'Clase 3', url: DEFAULT_REF_URL },
          { title: 'Base de datos - ventas', url: DEFAULT_REF_URL },
          { title: 'Base de datos - DSS', url: DEFAULT_REF_URL },
          { title: 'DSS y ESS', url: DEFAULT_REF_URL },
          { title: 'Instrucciones Pago Bonos', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Unidad 2: Sistemas para la gestión de información y datos',
        content: 'SAGEI, CRM, marcos ágiles y visualización operativa.',
        assignments: [
          { title: 'Dashboard de Videojuegos', instructions: 'Presenta el tablero interactivo con indicadores del conjunto de videojuegos.', dueDate: '2026-09-17', dueTime: '20:50' },
        ],
        materials: [
          { title: 'Base de datos videojuegos', url: DEFAULT_REF_URL },
          { title: 'Clase 1 - SAGEI', url: DEFAULT_REF_URL },
          { title: 'CRM', url: DEFAULT_REF_URL },
          { title: 'SCRUM', url: DEFAULT_REF_URL },
          { title: 'Identifica tu rol', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Unidad 3: Business Intelligence',
        content: 'Historias de usuario, tableros Kanban, estimación y priorización.',
        materials: [
          { title: 'Historia de usuario', url: DEFAULT_REF_URL },
          { title: 'Ejemplo Kanban', url: DEFAULT_REF_URL },
          { title: 'Estimacion y prioridad', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Unidad 4: Data Mining',
        content: 'Gobierno de datos y tableros analíticos en Looker Studio.',
        assignments: [
          { title: 'Dashboard en Data Studio', instructions: 'Entrega el enlace y capturas de tu dashboard analítico.', dueDate: '2026-11-05', dueTime: '21:00' },
          { title: 'Laboratorio Looker - DataStudio', instructions: 'Entrega el laboratorio práctico de indicadores en Looker Studio.', dueDate: '2026-11-12', dueTime: '20:45' },
        ],
        materials: [
          { title: 'Criterios de aceptacion', url: DEFAULT_REF_URL },
          { title: 'Gobierno de datos', url: DEFAULT_REF_URL },
          { title: 'Base 1', url: DEFAULT_REF_URL },
          { title: 'Base 2', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Evaluaciones',
        content: 'Parciales prácticos, documentación y recuperatorios del semestre.',
        assignments: [
          { title: 'Resolucion parcial practico', instructions: 'Sube la resolución del primer parcial práctico.', dueDate: '2026-09-10', dueTime: '19:45' },
          { title: 'Recuperatorio - Parcial 1', instructions: 'Sube la entrega del recuperatorio del Parcial 1.', dueDate: '2026-09-24', dueTime: '20:30' },
          { title: 'Documentación Parcial 2', instructions: 'Entrega la documentación técnica del Parcial 2.', dueDate: '2026-10-25', dueTime: '23:00' },
          { title: 'Documento Parcial 3', instructions: 'Entrega el documento final del Parcial 3.', dueDate: '2026-11-23', dueTime: '21:00' },
        ],
        materials: [
          { title: 'Base A - Parcial 1', url: DEFAULT_REF_URL },
          { title: 'Base B - Parcial 1', url: DEFAULT_REF_URL },
          { title: 'Base C - Parcial 1', url: DEFAULT_REF_URL },
          { title: 'Instrucciones Recuperatorio', url: DEFAULT_REF_URL },
          { title: 'Recuperatorio Base de datos', url: DEFAULT_REF_URL },
        ],
      },
    ],
  },
  {
    sigla: 'SIS-251',
    code: 'sis-251',
    name: 'Ingeniería de Datos',
    description: 'Semestre 2-2026 · Paralelo 1 · Ingeniería de Sistemas (SIS-251).',
    weights: { assignments: 70, quizzes: 30 },
    generalAssignments: [],
    generalMaterials: [
      { title: 'BIBLIOGRAFÍA', url: DEFAULT_REF_URL },
      { title: 'Plan de Asignatura', url: DEFAULT_REF_URL },
    ],
    units: [
      {
        title: 'Analítica de Datos — Análisis Exploratorio y Transformación',
        content: 'Exploración de conjuntos de datos, limpieza y transformación en Python.',
        assignments: [
          { title: 'Tiqueo EDA Práctica 3', instructions: 'Sube tu cuaderno de análisis exploratorio de la Práctica 3.', dueDate: '2026-09-04', dueTime: '23:59' },
          { title: 'Primer Examen Práctico', instructions: 'Entrega el cuaderno y resultados del Primer Examen Práctico.', dueDate: '2026-09-09', dueTime: '14:00' },
          { title: 'Segundo Examen Práctico', instructions: 'Entrega el cuaderno y evaluación del Segundo Examen Práctico.', dueDate: '2026-10-28', dueTime: '13:30' },
        ],
        materials: [
          { title: 'EDA - Código python y datasets', url: DEFAULT_REF_URL },
          { title: 'EDA - Teoría', url: DEFAULT_REF_URL },
          { title: 'Intro Ingeniería de Datos', url: DEFAULT_REF_URL },
        ],
      },
      {
        title: 'Técnicas de Aprendizaje Supervisado — Evaluación de Modelos',
        content: 'Modelos de clasificación y regresión, validación cruzada y métricas de evaluación.',
      },
      {
        title: 'Visualización y Comunicación de Datos',
        content: 'Diseño de gráficos analíticos y comunicación de hallazgos basados en datos.',
      },
    ],
  },
];

async function ensureMaterial(client, { institutionId, courseId, unitId, title, url, position, createdBy }) {
  const existing = await client.query(
    `SELECT id FROM auluniva.course_materials
     WHERE institution_id=$1 AND course_id=$2 AND title=$3 AND COALESCE(unit_id::text, '')=COALESCE($4::text, '')`,
    [institutionId, courseId, title, unitId],
  );
  if (existing.rowCount) return existing.rows[0].id;
  const inserted = await client.query(
    `INSERT INTO auluniva.course_materials (
       institution_id, course_id, unit_id, title, description, kind, external_url, state, position, created_by
     ) VALUES ($1,$2,$3,$4,$5,'link',$6,'published',$7,$8) RETURNING id`,
    [
      institutionId,
      courseId,
      unitId,
      title,
      `Recurso de referencia del semestre 2-2026: ${title}.`,
      url,
      position,
      createdBy,
    ],
  );
  return inserted.rows[0].id;
}

async function ensureAssignment(client, { institutionId, courseId, unitId, spec }) {
  const existing = await client.query(
    'SELECT id FROM auluniva.course_assignments WHERE institution_id=$1 AND course_id=$2 AND title=$3',
    [institutionId, courseId, spec.title],
  );
  if (existing.rowCount) return existing.rows[0].id;
  const dueAt = boIso(spec.dueDate, spec.dueTime || '23:59');
  const cutoffAt = addHoursIso(dueAt, 48);
  const inserted = await client.query(
    `INSERT INTO auluniva.course_assignments (
       institution_id, course_id, unit_id, title, instructions, due_date,
       state, accepting_responses, time_zone, due_at, cutoff_at
     ) VALUES ($1,$2,$3,$4,$5,$6,'published',true,$7,$8,$9) RETURNING id`,
    [
      institutionId,
      courseId,
      unitId,
      spec.title,
      spec.instructions,
      spec.dueDate,
      TZ,
      dueAt,
      cutoffAt,
    ],
  );
  return inserted.rows[0].id;
}

async function ensureQuiz(client, { institutionId, courseId, unitId, spec, createdBy }) {
  const existing = await client.query(
    'SELECT id FROM auluniva.course_quizzes WHERE institution_id=$1 AND course_id=$2 AND title=$3',
    [institutionId, courseId, spec.title],
  );
  let quizId;
  if (existing.rowCount) {
    quizId = existing.rows[0].id;
  } else {
    const inserted = await client.query(
      `INSERT INTO auluniva.course_quizzes (
         institution_id, course_id, unit_id, title, instructions, state,
         open_at, close_at, time_zone, time_limit_minutes, max_attempts,
         grading_policy, shuffle_questions, shuffle_options, results_policy, created_by
       ) VALUES ($1,$2,$3,$4,$5,'published',$6,$7,$8,20,2,'best',false,false,'immediate',$9)
       RETURNING id`,
      [
        institutionId,
        courseId,
        unitId,
        spec.title,
        spec.instructions,
        spec.openAt,
        spec.closeAt,
        TZ,
        createdBy,
      ],
    );
    quizId = inserted.rows[0].id;
  }

  for (let i = 0; i < spec.questions.length; i += 1) {
    const q = spec.questions[i];
    let questionId;
    const qRes = await client.query(
      'SELECT id FROM auluniva.course_quiz_questions WHERE institution_id=$1 AND course_id=$2 AND prompt=$3',
      [institutionId, courseId, q.prompt],
    );
    if (qRes.rowCount) {
      questionId = qRes.rows[0].id;
    } else {
      const inserted = await client.query(
        `INSERT INTO auluniva.course_quiz_questions (
           institution_id, course_id, kind, prompt, points_units, options_json, answer_key_json, created_by
         ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8) RETURNING id`,
        [
          institutionId,
          courseId,
          q.kind,
          q.prompt,
          q.pointsUnits,
          JSON.stringify(q.options),
          JSON.stringify(q.answerKey),
          createdBy,
        ],
      );
      questionId = inserted.rows[0].id;
    }
    await client.query(
      `INSERT INTO auluniva.course_quiz_items (institution_id, course_id, quiz_id, question_id, position, points_units)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (institution_id, course_id, quiz_id, question_id) DO NOTHING`,
      [institutionId, courseId, quizId, questionId, i + 1, q.pointsUnits],
    );
  }
  return quizId;
}

export async function seedSemestre(databaseUrl) {
  const dbName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!dbName.startsWith('auluniva_')) throw new Error('Solo se permiten bases auluniva_*.');

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const actual = await client.query('SELECT current_database() AS name');
    if (actual.rows[0].name !== dbName) {
      throw new Error('La base conectada no coincide con la URL.');
    }

    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout = '5s'");
    await client.query('SELECT pg_advisory_xact_lock(1791417601)');

    const instRes = await client.query("SELECT id FROM auluniva.institutions WHERE code='demo'");
    if (!instRes.rowCount) {
      throw new Error('No existe Institución demo. Ejecuta primero apps/api/scripts/seed-demo.mjs.');
    }
    const institutionId = instRes.rows[0].id;

    const teacherRes = await client.query(
      `SELECT ta.id AS account_id, ta.user_id
       FROM auluniva.teaching_accounts ta
       JOIN auluniva.users u ON u.id = ta.user_id
       WHERE ta.institution_id=$1 AND lower(u.email)='docente@demo.auluniva.test' AND ta.active=true`,
      [institutionId],
    );
    if (!teacherRes.rowCount) {
      throw new Error('No existe el docente demo (docente@demo.auluniva.test). Ejecuta primero seed-demo.mjs.');
    }
    const teachingAccountId = teacherRes.rows[0].account_id;
    const teacherUserId = teacherRes.rows[0].user_id;

    const studentsRes = await client.query(
      `SELECT id AS account_id FROM auluniva.student_accounts WHERE institution_id=$1 AND active=true`,
      [institutionId],
    );
    const studentAccountIds = studentsRes.rows.map((r) => r.account_id);

    let periodId;
    const periodRes = await client.query(
      "SELECT id FROM auluniva.academic_periods WHERE institution_id=$1 AND code='2-2026'",
      [institutionId],
    );
    if (periodRes.rowCount) {
      periodId = periodRes.rows[0].id;
    } else {
      const inserted = await client.query(
        `INSERT INTO auluniva.academic_periods (institution_id, name, code, starts_on, ends_on, active)
         VALUES ($1, 'Semestre 2-2026', '2-2026', '2026-08-03', '2026-12-18', true) RETURNING id`,
        [institutionId],
      );
      periodId = inserted.rows[0].id;
    }

    const loaded = [];

    for (const courseSpec of SEMESTER_COURSES) {
      let subjectId;
      const subRes = await client.query(
        'SELECT id FROM auluniva.subjects WHERE institution_id=$1 AND code=$2',
        [institutionId, courseSpec.code],
      );
      if (subRes.rowCount) {
        subjectId = subRes.rows[0].id;
      } else {
        const inserted = await client.query(
          `INSERT INTO auluniva.subjects (institution_id, name, code, description, active)
           VALUES ($1, $2, $3, $4, true) RETURNING id`,
          [institutionId, courseSpec.name, courseSpec.code, courseSpec.description],
        );
        subjectId = inserted.rows[0].id;
      }

      let courseId;
      const courseRes = await client.query(
        'SELECT id FROM auluniva.courses WHERE institution_id=$1 AND lower(code)=lower($2)',
        [institutionId, courseSpec.code],
      );
      if (courseRes.rowCount) {
        courseId = courseRes.rows[0].id;
        await client.query(
          'UPDATE auluniva.courses SET subject_id=COALESCE(subject_id, $1), period_id=COALESCE(period_id, $2) WHERE id=$3',
          [subjectId, periodId, courseId],
        );
      } else {
        const inserted = await client.query(
          `INSERT INTO auluniva.courses (institution_id, name, code, description, subject_id, period_id)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [institutionId, courseSpec.name, courseSpec.code, courseSpec.description, subjectId, periodId],
        );
        courseId = inserted.rows[0].id;
      }

      await client.query(
        `INSERT INTO auluniva.teaching_grants (institution_id, account_id, course_id, capabilities, active)
         VALUES ($1, $2, $3, $4::text[], true)
         ON CONFLICT (institution_id, account_id, course_id) DO UPDATE SET capabilities=EXCLUDED.capabilities, active=true`,
        [institutionId, teachingAccountId, courseId, ALL_TEACHER_CAPS],
      );

      for (const accountId of studentAccountIds) {
        await client.query(
          `INSERT INTO auluniva.course_enrollments (institution_id, account_id, course_id, active)
           VALUES ($1, $2, $3, true)
           ON CONFLICT (institution_id, account_id, course_id) DO NOTHING`,
          [institutionId, accountId, courseId],
        );
      }

      let matPos = 1;
      for (const m of courseSpec.generalMaterials) {
        await ensureMaterial(client, {
          institutionId,
          courseId,
          unitId: null,
          title: m.title,
          url: m.url,
          position: matPos++,
          createdBy: teacherUserId,
        });
      }
      for (const a of courseSpec.generalAssignments) {
        await ensureAssignment(client, { institutionId, courseId, unitId: null, spec: a });
      }

      for (let uIdx = 0; uIdx < courseSpec.units.length; uIdx += 1) {
        const uSpec = courseSpec.units[uIdx];
        let unitId;
        const uRes = await client.query(
          'SELECT id FROM auluniva.course_units WHERE institution_id=$1 AND course_id=$2 AND position=$3',
          [institutionId, courseId, uIdx + 1],
        );
        if (uRes.rowCount) {
          unitId = uRes.rows[0].id;
        } else {
          const inserted = await client.query(
            `INSERT INTO auluniva.course_units (institution_id, course_id, title, content, state, position)
             VALUES ($1, $2, $3, $4, 'published', $5) RETURNING id`,
            [institutionId, courseId, uSpec.title, uSpec.content, uIdx + 1],
          );
          unitId = inserted.rows[0].id;
        }

        let uMatPos = 1;
        for (const m of uSpec.materials ?? []) {
          await ensureMaterial(client, {
            institutionId,
            courseId,
            unitId,
            title: m.title,
            url: m.url,
            position: uMatPos++,
            createdBy: teacherUserId,
          });
        }
        for (const a of uSpec.assignments ?? []) {
          await ensureAssignment(client, { institutionId, courseId, unitId, spec: a });
        }
        for (const q of uSpec.quizzes ?? []) {
          await ensureQuiz(client, { institutionId, courseId, unitId, spec: q, createdBy: teacherUserId });
        }
      }

      await client.query(
        `INSERT INTO auluniva.course_grade_categories (institution_id, course_id, name, source, weight_percent, position)
         VALUES ($1,$2,'Tareas','assignment',$3,1), ($1,$2,'Cuestionarios','quiz',$4,2)
         ON CONFLICT (institution_id, course_id, position) DO NOTHING`,
        [institutionId, courseId, courseSpec.weights.assignments, courseSpec.weights.quizzes],
      );

      for (const forumSpec of [
        { kind: 'announcements', title: 'Anuncios del curso', description: 'Avisos oficiales de la materia.' },
        { kind: 'discussion', title: 'Foro de consultas', description: 'Espacio para dudas sobre unidades y tareas.' },
      ]) {
        const fRes = await client.query(
          'SELECT id FROM auluniva.course_forums WHERE institution_id=$1 AND course_id=$2 AND title=$3',
          [institutionId, courseId, forumSpec.title],
        );
        if (!fRes.rowCount) {
          await client.query(
            `INSERT INTO auluniva.course_forums (institution_id, course_id, title, description, kind, created_by)
             VALUES ($1,$2,$3,$4,$5,$6)`,
            [institutionId, courseId, forumSpec.title, forumSpec.description, forumSpec.kind, teacherUserId],
          );
        }
      }

      loaded.push(`${courseSpec.sigla} (${courseSpec.name})`);
    }

    await client.query('COMMIT');
    console.log(
      `Seed semestre 2-2026 aplicado en ${dbName}: periodo 2-2026, ${loaded.length} materias/cursos, ${studentAccountIds.length} estudiantes matriculados.`,
    );
    for (const item of loaded) console.log(`  - ${item}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (existsSync(ENV_PATH)) process.loadEnvFile(ENV_PATH);
    const databaseUrl = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error('Falta MIGRATION_DATABASE_URL o DATABASE_URL.');
    await seedSemestre(databaseUrl);
  } catch (err) {
    console.error(err instanceof Error ? err.message : 'No se pudo sembrar el semestre 2-2026.');
    process.exitCode = 1;
  }
}
