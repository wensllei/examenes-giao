# Casa Ruiz — catálogo web + admin

Catálogo en línea para Casa Ruiz (venta de productos mexicanos y
latinoamericanos), con carrito de pedido, checkout simulado, y un panel de
administración con login para agregar/editar/desactivar productos.

## Estado actual: dentro de `examenes-giao`, en una ruta oculta

Casa Ruiz vive ahora como parte real de este mismo proyecto Next.js,
desplegado en Vercel junto con el sistema de exámenes de INACIEP — **no**
depende de Claude ni de ninguna cuenta para verse, cualquier visitante
puede abrirlo directamente:

- Catálogo público: `https://examenes-giao.vercel.app/casa-ruiz-x7f2k9`
- Admin: `https://examenes-giao.vercel.app/casa-ruiz-x7f2k9/admin`

La ruta (`/casa-ruiz-x7f2k9`) es intencionalmente no adivinable y no está
enlazada desde ninguna navegación visible del sitio (ni del lado de
INACIEP ni del propio Casa Ruiz) — es "oculta por url", no protegida por
login para el catálogo público. El admin sí pide contraseña.

Este directorio (`proyecto-CasaRuiz/`) sigue siendo la fuente original de
las fotos y el logo. El código del sitio real vive en
`src/app/casa-ruiz-x7f2k9/` dentro del proyecto Next.js — ver ahí para
tocar diseño/comportamiento; los archivos `sitio/*.html` de este
directorio son la versión anterior (Claude Artifact), archivada solo como
referencia histórica, ya no es la que está en línea.

## Arquitectura (real, Next.js + Supabase)

- **Datos**: tabla `casaruiz_productos` en la misma base de datos Supabase
  del proyecto (migración `supabase/migrations/0022_casaruiz.sql`), con
  service_role (`createAdminClient()`) tanto para las páginas públicas
  como para el admin — mismo patrón que el resto del sistema (RLS
  habilitado sin políticas, sin acceso anon directo).
- **Imágenes**: bucket público `casaruiz-productos` en Supabase Storage
  para las fotos que suba el admin; las 11 fotos originales de este
  directorio se sirven como estáticas desde `public/casaruiz-seed/`.
- **Admin — login**: NO usa Supabase Auth ni el login/MFA de INACIEP a
  propósito, para mantener ambos paneles completamente independientes. Es
  una sola contraseña compartida (`CASARUIZ_ADMIN_PASSWORD` en
  `.env.local`) que abre una cookie httpOnly firmada con HMAC
  (`CASARUIZ_ADMIN_SECRET`) — mismo mecanismo que ya usa la sesión de
  examen del participante (`src/lib/exam/session-cookie.ts`), adaptado en
  `src/lib/casaruiz/admin-session.ts`.
- **Carrito**: `localStorage` del navegador — no se comparte entre
  visitantes ni se guarda en el servidor.
- **Checkout**: simulado, no procesa ningún cargo real; solo genera un
  folio de confirmación.
- **WhatsApp**: botón flotante con el número real, `+1 813 659 8616`.

## Cómo cambiar la contraseña del admin o la ruta oculta

- Contraseña: editar `CASARUIZ_ADMIN_PASSWORD` en `.env.local` (y en
  Vercel → Environment Variables). Cambiarla invalida cualquier sesión de
  admin abierta.
- Ruta oculta: renombrar la carpeta `src/app/casa-ruiz-x7f2k9/` a otro
  slug y actualizar las referencias a esa ruta dentro de sus propios
  archivos (enlaces internos, cookie `path`, WhatsApp, etc.).

---
Copyright 2026 Casa Ruiz.
