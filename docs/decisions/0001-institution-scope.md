# ADR 0001: alcance institucional

Fecha: 2026-10-07.
Estado: aceptada por el responsable del proyecto.

## Decisión

Una institución por instalación inicialmente.
Identidad institucional explícita desde el primer modelo persistente.

## Consecuencias

No implementar ahora selección de tenant, facturación multiinstitucional,
bases por tenant ni políticas RLS.
Evitar identificadores mágicos y roles docentes globales.
Preparar claves, consultas, archivos y configuraciones con alcance institucional.
La estructura interna admite varios campus y organización académica configurable.

## Evolución hacia varias instituciones

1. Resolver la institución activa mediante una fuente confiable del servidor.
2. Verificar pertenencias, permisos por objeto y relaciones entre instituciones.
3. Elegir aislamiento de datos según necesidades: políticas por filas,
   bases separadas u otra estrategia justificada.
4. Acotar colas, cachés, archivos, auditoría y credenciales por institución.
5. Migrar datos existentes y probar accesos cruzados, backups y restauraciones.
6. Incorporar cuotas y límites operativos.

Esta preparación reduce el rediseño del dominio; la evolución seguirá requiriendo
ingeniería, migraciones y pruebas. institution_id por sí solo no asegura aislamiento.
