# ADR0028: archivos de diseño de Studio

Fecha: 16 de octubre de 2026. Incremento26; implementación para revisión.

## Alcance y recorrido

El responsable elige retomar Auluniva Studio después de una revisión universitaria
sin cambios de código. Esta entrega permite reutilizar un diseño real mediante
Importar y exportar, dentro del panel existente. No cambia la arquitectura de la
defensa ni introduce tecnologías para cumplir su rúbrica.

Exportar descarga los ajustes actuales del editor, incluidos cambios locales
válidos. Elegir archivo lo lee y valida localmente; no cambia el editor. Probar en
el editor reemplaza su configuración local y actualiza el lienzo. Si hay cambios
sin guardar, el panel lo indica antes de reemplazarlos y permite exportarlos.
Cancelar conserva esos cambios. Deshacer vuelve al borrador guardado o publicado,
como antes; no recupera una pila adicional de ediciones locales.

Guardar borrador y Publicar siguen siendo operaciones separadas y autorizadas.
El archivo no contiene versiones de concurrencia del origen: el borrador usa la
base y los contadores de la instalación de destino. No se publica al importar.

## Contrato

JSON UTF-8 de hasta 131072 bytes (128 KiB), incluso con todos los textos al máximo
y caracteres que JSON necesita escapar:

```json
{
  "format": "auluniva-studio",
  "version": 1,
  "settings": {
    "brandColor": "#ce3225",
    "headingFont": "expressive",
    "corners": "rounded",
    "canvas": "mist",
    "spacing": "comfortable"
  }
}
```

La exportación añade accessPage completo: textos es/en, estilos de títulos,
composición y superficie. El ejemplo mínimo se adapta a los valores originales.
Snapshots sin composición/superficie/alineación reciben la herencia ya existente.
El formato de archivo1 es independiente de los esquemas de tema2 y página1.
Versiones futuras desconocidas se rechazan; no se promete compatibilidad inversa.

El sobre y settings rechazan claves desconocidas. El contrato compartido valida
colores/contraste, textos, idiomas y bloques antes de normalizar. El límite se
comprueba por File.size antes de leer, y por bytes UTF-8 en el parser compartido.
Se admite BOM UTF-8 inicial. MIME/extensión orientan el selector, no prueban validez.
Archivo incompatible, demasiado grande o ilegible conserva el diseño actual.

## Seguridad, persistencia y evolución

La proyección exporta solo ajustes de diseño. No incluye IDs institucionales,
usuarios, sesiones, permisos, datos académicos, versiones de publicación ni
historial. Los textos escritos por la institución sí viajan literalmente en ambos
idiomas, sin traducción automática. Es un diseño reutilizable, no un backup.
No CSS/JavaScript, URLs o fuentes arbitrarias, ni dependencias o migraciones nuevas.

La lectura es local al navegador y no llama a la API. El servidor revalida los
ajustes por el guardado existente: permisos, origen, institución de sesión,
versiones, contraste, transacción y auditoría mantienen su autoridad. La selección
pendiente se invalida al bloquearse el editor; lecturas obsoletas o posteriores al
desmontaje no se aplican. El archivo nunca concede acceso a otra instalación.

Una institución por instalación. Para futuras instalaciones múltiples, el archivo
seguirá sin contexto de autoridad; resolver el destino corresponde al servidor.
CSS avanzado, activos de marca, archivos comprimidos y migradores entre versiones
requieren otro incremento. Resultados y límites reales en entrega26.
