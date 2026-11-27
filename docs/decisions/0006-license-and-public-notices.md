# ADR 0006: GPLv3 o posterior y avisos del proyecto

Fecha: 2026-10-10. Estado: implementada para revisión.
El responsable aplaza probar cuentas porque está fuera de casa y solicita términos,
privacidad, servicio y licencia. Al consultar su preferencia pide el modelo de Moodle,
uso abierto para cualquiera y créditos. No se inicia organización académica.

## Decisión

GNU GPLv3 o posterior (GPL-3.0-or-later) para el material original: código, scripts,
documentación y gráficos. Conservar licencias de terceros y avisos existentes.
LICENSE íntegro de SPDX, copia de descarga idéntica y metadatos en los tres paquetes.
El README registra la concesión. No se publica repositorio ni se hace un trámite de
registro. La autoría colectiva debe detallarse con personas y aportes antes de release.

El alcance comprende usos comerciales, preservación de avisos, cambios identificados
y fuente correspondiente al distribuir, según GPL. No se impone un logo permanente
ni se afirma que todas las modificaciones privadas o servicios deban publicarse.
La página Licencia y créditos mantiene accesibles los avisos legales de la interfaz.
No elegir AGPL o una licencia permisiva al margen de la referencia explícita del usuario.

Términos y Privacidad informan sobre la copia en desarrollo. Se distinguen proyecto,
operador de instalación y eventual servicio contratado; no se inventan SLA,
reembolsos, país aplicable, contacto, certificaciones o derechos registrados.
No se pide aceptación: todavía no hay contrato definitivo ni registro de consentimiento.

La privacidad se basa en código actual: institución pública, primera cuenta, hashes
de credenciales y sesiones, contadores con hashes de correo/IP, cookie de ocho horas.
Caducidad y limpieza oportunista se distinguen de eliminación inmediata. No se
añade analítica ni un sistema de cookies. La falta de borrado/exportación, operador
legal y conservación formal se comunica. Estas páginas no certifican cumplimiento.

## Implementación

Tres rutas públicas estáticas con componente de lectura común e índice de anclas.
Enlaces en pie existente, sin ampliar el menú principal. Tokens y tipografía
Apertura viva; aviso de alcance redondeado, sin animación ni etiquetas ornamentales.
Términos y Privacidad llevan noindex durante la revisión del operador.
Copias completas de OFL y avisos iniciales de fuentes en THIRD_PARTY_NOTICES.md.

## Límites y revisión

Identidad/contacto/jurisdicción del operador pendientes; hace falta adaptación y
revisión jurídica para servicio externo. Auditoría completa de dependencias,
publicación del código, registro nominal de contribuciones y marca son pasos
separados. La cuenta y organización académica siguen pendientes de revisión humana.

Fuentes y explicación de la decisión en docs/licensing.md.
Resultados realmente ejecutados en docs/development-journal.md.
