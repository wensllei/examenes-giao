# Handoff — Sistema de Exámenes GIAO (para continuar en otro chat)

> Este archivo resume lo hablado y hecho en la sesión del **2026-08-04 / 2026-08-05**,
> para no tener que re-explicar todo desde cero en un chat nuevo. Claude no comparte
> memoria entre conversaciones — pega este archivo (o pide que lo lea con `Read`) al
> abrir el chat nuevo.
>
> El documento base del proyecto (funcionamiento del sistema original en PHP,
> decisiones de arquitectura, modelo de datos original) sigue siendo
> **[CONTEXT.md](CONTEXT.md)** — este archivo es un complemento centrado en lo
> operativo/de sesión, no lo reemplaza.

---

## 1. Qué se hizo en esta sesión

1. Se leyó `CONTEXT.md` completo (ya existía de una conversación anterior) para
   entender el sistema original de GIAO v8 y el alcance de fase 1 del proyecto nuevo.
2. Se resolvieron las 3 preguntas abiertas que quedaban en `CONTEXT.md` sección 6:
   - **Banco de preguntas:** modelo completo (tipos multiple/verdadero_falso/texto_libre,
     selección aleatoria), no una versión simplificada.
   - **Certificación:** sí, con folio propio (tabla `certificados`, numeración por
     certificación).
   - **Participantes vs sesión:** separados en dos tablas (`participantes` = inscripción,
     `exam_sesiones` = cada intento con su password/cronómetro), igual que
     `exam_registros`/`exam_sesiones` en GIAO original.
3. Se generó la migración SQL completa:
   **[supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql)** — 9 tablas:
   `certificaciones`, `bancos_preguntas`, `banco_items`, `examenes`, `exam_items`,
   `participantes`, `exam_sesiones`, `exam_respuestas`, `certificados`. RLS activado en
   todas (bloqueo por defecto; el backend debe usar la `service_role` key).
4. **Decisión tomada y luego revertida el mismo día:** se consideró un puente de
   sincronización entre `certificados` (Supabase) y `detalle_user_titulacion` (tabla de
   GIAO en MySQL) para no duplicar folios. Se revirtió porque **al usuario le
   comentaron que el proyecto/grupo GIAO va a desaparecer** — no tiene sentido construir
   una integración hacia un sistema que dejará de existir. La tabla `certificados`
   quedó 100% independiente, sin columnas `sync_giao_*`. Ver `CONTEXT.md` sección 6,
   punto 2, para el detalle completo de esta decisión y su reversión.
5. **Migración aplicada en Supabase (2026-08-04).** El archivo `0001_init.sql` se aplicó
   contra el proyecto real (`qkcqyyhezvvmnyifreoq`) vía `mcp__supabase__apply_migration`.
   Las 9 tablas existen y confirman `rls_enabled: true` (verificado con `list_tables`).
   Antes de aplicar se corrigió el comentario de cabecera del archivo, que había quedado
   desactualizado mencionando el puente hacia `detalle_user_titulacion` como si aún
   existiera (el cuerpo del SQL nunca tuvo columnas `sync_giao_*`, solo el comentario
   estaba desfasado).
   - `get_advisors` (security) reportó 9 avisos INFO "RLS enabled, no policy" — esperado
     por diseño, sin acción requerida.
   - Reportó también 2 avisos WARN sobre una función `public.rls_auto_enable()`
     `SECURITY DEFINER` ejecutable por `anon`/`authenticated`. **Esta función no vino de
     `0001_init.sql`** — ya existía en el proyecto Supabase antes de esta sesión (posible
     utilidad del propio dashboard/plantilla de Supabase). Pendiente de revisar su
     definición y decidir si revocar el `EXECUTE` público.

---

## 2. Estado de la conexión MCP a Supabase (importante — trabajo en progreso)

- El usuario **agregó el MCP server de Supabase** a la config del proyecto
  (`/Users/wenslleisulbaran/.claude.json`, bajo el proyecto
  `/Users/wenslleisulbaran/Desktop/examenes-giao`), con:
  - `command: npx -y @supabase/mcp-server-supabase@latest --project-ref=qkcqyyhezvvmnyifreoq`
  - `env.SUPABASE_ACCESS_TOKEN` ya configurado (token real, no se repite aquí por
    seguridad — está en `.claude.json`).
- **Project ref de Supabase:** `qkcqyyhezvvmnyifreoq`
- **Problema encontrado:** el MCP no cargaba tras reiniciar la sesión. Diagnóstico:
  - Esta Mac usa `nvm` para Node.js, con Node `v24.15.0` instalado en
    `~/.nvm/versions/node/v24.15.0/`.
  - **No había versión default fijada** (`nvm alias default` estaba vacío/`none`), así
    que cualquier proceso no-interactivo (como el que lanza los MCP servers) no
    encontraba `node`/`npx` en su `PATH`.
- **Fix aplicado:** se corrió `nvm alias default v24.15.0`. Verificado en un shell
  limpio (`env -i ... bash -lc 'source ~/.nvm/nvm.sh; node -v; npx -v'`) que ahora sí
  resuelve correctamente. También se pre-descargó el paquete
  `@supabase/mcp-server-supabase@latest` (v0.9.0 confirmado) para que el primer arranque
  real sea rápido.
- **Pendiente al momento de este handoff:** el usuario iba a **reiniciar la sesión una
  vez más** para que el MCP cargue con el `PATH` ya corregido. No se confirmó todavía
  si tras ese reinicio las herramientas de Supabase aparecieron.

### Qué se hizo (resuelto 2026-08-04)
1. El usuario cerró VSCode por completo (`Cmd+Q`, no solo la ventana/sesión de chat) y
   lo reabrió — eso era lo que faltaba para que el MCP heredara el `PATH` con el fix de
   `nvm alias default v24.15.0` ya aplicado.
2. Tras reabrir, las herramientas `mcp__supabase__*` aparecieron disponibles.
3. Se aplicó la migración (ver punto 5 de la sección 1 arriba). **Ya no es un
   pendiente.**

---

## 3. Decisiones de arquitectura ya firmes (no volver a preguntar)

- **Independencia total de GIAO**, sin excepciones (ver `CONTEXT.md` inicio + sección 6
  punto 2). El grupo GIAO va a desaparecer, así que esto queda reforzado, no solo por
  decisión de diseño sino por necesidad práctica.
- Stack: **Next.js/React en Vercel** (frontend/backend) + **Supabase Free** (DB) +
  proveedor de email transaccional aún sin elegir (Resend vs Postmark, ambos viables
  para 16 usuarios).
- Fase 1 **sin pasarela de pago** — cobro manual fuera del sistema, ya hecho para las
  16 personas actuales.
- Modelo de datos: banco de preguntas completo, certificación con folio propio,
  participantes separados de sesiones de examen.

## 4. Pendientes generales del proyecto (de `CONTEXT.md` sección 6, aún abiertos)

1. ~~Aplicar la migración `0001_init.sql` en Supabase~~ **Hecho (2026-08-04)**, ver
   sección 1, punto 5 y sección 2 de este archivo.
2. Revisar la función `public.rls_auto_enable()` (`SECURITY DEFINER`, preexistente en el
   proyecto Supabase, no viene de nuestra migración) — decidir si revocar `EXECUTE` para
   `anon`/`authenticated` (ver aviso WARN de `get_advisors`, sección 1 punto 5).
3. Workflow de GitHub Actions para evitar que Supabase Free pause el proyecto tras 7
   días de inactividad.
4. Elegir proveedor de email transaccional (Resend vs Postmark) e implementar el envío
   de credenciales.
5. Arrancar el proyecto Next.js (aún no creado).
