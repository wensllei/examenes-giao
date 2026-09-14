# Casa Ruiz — catálogo web + admin

Catálogo en línea para Casa Ruiz (venta de productos mexicanos y
latinoamericanos), con carrito de pedido, checkout simulado, y un panel de
administración con login para agregar/editar/desactivar productos.

## ⚠️ Estado actual: alojado como Claude Artifact — TEMPORAL

Este sitio hoy vive publicado como un **Claude Artifact** (una página web
alojada en claude.ai), no en un servidor propio:

- URL pública: `https://claude.ai/code/artifact/1955221c-e305-4eb2-b892-c84213f5c59e`
- Se eligió esta ruta porque el usuario no tenía un servidor propio donde
  mostrarlo de inmediato.

**Esto es un acomodo temporal, no la solución final**, por dos razones que
el usuario ya señaló:

1. La URL es visiblemente de `claude.ai` — no se ve como un sitio propio
   de la marca, y el usuario no quiere que los clientes se enteren de que
   se construyó con Claude.
2. No hay confirmación 100% garantizada de que un visitante **sin cuenta
   de Claude** pueda abrir el link sin fricción — el modelo de
   "compartir" de los Artifacts está pensado ante todo para compartir
   dentro del ecosistema de Claude, no como hosting público genérico.

**Pendiente cuando haya tiempo/prioridad**: migrar este sitio a hosting
real con dominio propio (ej. desplegado en Vercel, como el proyecto
`examenes-giao` de este mismo repositorio) — ahí el link ya no tendría
ningún rastro de Claude y quedaría accesible para cualquier visitante sin
excepción, igual que cualquier sitio web normal.

## Archivos de este directorio

- `*.jpeg` — fotos originales de producto y el logo, tal como los dio el
  usuario. Fuente de verdad para las imágenes.
- `sitio/app-template.html` — **el código fuente real del sitio** (HTML +
  Tailwind Play CDN + JS vanilla, sin build step). Editar este archivo es
  la forma correcta de cambiar el diseño o el comportamiento del sitio.
- `sitio/index.html` — el mismo archivo anterior, pero con los datos de
  productos ya "horneados" (JSON en base64 embebido) — es exactamente lo
  que está publicado hoy como Artifact. Se regenera desde
  `app-template.html` + los datos, no se edita a mano.
- `sitio/shell.html` — copia idéntica de `app-template.html` (con los
  placeholders `__PRODUCTS_DATA_B64__` / `__ADMIN_PASSWORD_HASH__` sin
  reemplazar) — el propio sitio la descarga en tiempo de ejecución cuando
  el admin guarda un cambio, para reconstruirse a sí mismo con los datos
  nuevos y volver a publicarse. Ver la función `buildAndPublish()` dentro
  del script del archivo.

## Cómo funciona (arquitectura, para retomarlo después)

No hay backend ni base de datos — es un sitio 100% estático que se
**auto-publica**: los datos de productos viven como un JSON embebido
directamente en el HTML. Cuando el admin agrega/edita/desactiva un
producto desde el panel, el propio navegador reconstruye el HTML completo
(`shell.html` + los datos actualizados) y publica esa nueva versión vía la
capacidad `artifact` de Claude — por eso solo el dueño del Artifact (quien
lo publicó) puede guardar cambios de verdad; alguien con acceso de solo
lectura vería el error correspondiente al intentar guardar.

- **Login de admin**: contraseña `CasaRuiz2026!` (hash SHA-256 embebido en
  el código, no en texto plano) — cámbiala editando `ADMIN_HASH` en
  `app-template.html` y regenerando `index.html`/`shell.html`.
- **Imágenes nuevas** (subidas desde el admin después de la carga
  inicial): se comprimen en el navegador y se guardan como `data:` URI
  directamente en el JSON de productos — no hay subida a ningún storage
  externo.
- **Carrito**: `localStorage`, por navegador — no se comparte entre
  visitantes ni se guarda en ningún lado del lado del servidor.
- **Checkout**: 100% simulado, no procesa ningún cargo real ni guarda el
  pedido en ningún lado compartido (solo muestra un folio de
  confirmación).

Si se migra a hosting real (Vercel + dominio propio), lo más sencillo es
tratar `app-template.html` como punto de partida y, si se quiere un
admin con persistencia real entre visitantes, reemplazar el mecanismo de
"auto-publicación" por una base de datos real (ej. Supabase, como en
`examenes-giao`) — en ese punto sí se recuperaría edición multi-usuario y
acceso público sin ninguna de las limitaciones de Artifacts.

---
Copyright 2026 Casa Ruiz.
