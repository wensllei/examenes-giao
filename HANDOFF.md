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

## 5. Proyecto Next.js y repo GitHub (2026-08-04)

- Se generó el proyecto con `create-next-app` (Next.js 16, TypeScript, Tailwind, App
  Router, ESLint, `src/` dir) directo en la raíz de `examenes-giao/`, sin tocar
  `CONTEXT.md`/`HANDOFF.md`/`supabase/` (create-next-app no permite escribir en carpeta
  no vacía, así que se generó en un temporal y se movió el contenido a mano, incluyendo
  los dotfiles que el `mv` con glob se saltó la primera vez — `.next` del scaffold
  temporal se descartó, no se movió, se regenera con el build normal).
- `npm run build` corrió sin errores antes del primer commit (verificación de que el
  scaffold es funcional).
- Se inicializó git local (`git init`), commit inicial con todo el código + docs +
  migración.
- **Instalación de Homebrew + `gh` CLI** (la Mac no tenía ninguno de los dos):
  - Homebrew requirió sudo interactivo — no se pudo automatizar desde el entorno de
    Claude Code (sin terminal interactiva para contraseña); el usuario lo corrió en su
    propia Terminal.
  - **Gotcha encontrado:** el instalador de Homebrew falló la primera vez
    (`Failed to query latest Homebrew/brew Git tag`) porque `/Applications/XAMPP/xamppfiles/bin/head`
    aparece **antes** que `/usr/bin/head` en el `PATH` del usuario, y no es el `head` de
    Unix (parece un cliente HTTP bundleado con XAMPP) — rompe cualquier script que use
    `head` normal. Se resolvió anteponiendo `PATH="/usr/bin:/bin:/usr/sbin:/sbin:$PATH"`
    solo para el comando de instalación. **Este problema de PATH puede afectar otros
    comandos/scripts en esta Mac** — no se arregló de forma permanente (el usuario no lo
    pidió), solo se evadió puntualmente. Si algo más falla raro con `head` en esta
    máquina, este es la causa más probable.
  - Homebrew se instaló en `/usr/local` (Mac Intel, no Apple Silicon — coherente con
    macOS 12.7).
  - `gh auth login` con "Paste an authentication token" falló (`Bad credentials`) — se
    resolvió reintentando con **"Login with a web browser"**, que sí funcionó.
    Autenticado como usuario GitHub `wensllei`, scopes `gist, read:org, repo, workflow`.
- **Repo creado:** `https://github.com/wensllei/examenes-giao` (privado), vía
  `gh repo create examenes-giao --private --source=. --remote=origin --push`. Commit
  inicial ya está en `main`.
- **Vercel: pospuesto a petición explícita del usuario** (2026-08-04) — el repo ya está
  listo para importarse en Vercel cuando el usuario lo pida; no conectar por iniciativa
  propia.

## 6. Admin: login + CRUD de certificaciones (2026-08-05)

- **Auth del admin:** Supabase Auth (email + password), decidido con el usuario para
  soportar 2-5 administradores. `src/lib/supabase/{client,server,admin,middleware}.ts`
  siguiendo el patrón oficial de `@supabase/ssr` para App Router. `src/proxy.ts` (Next 16
  renombró `middleware.ts` → `proxy.ts`, ya migrado con el codemod oficial) protege todo
  `/admin/*` excepto `/admin/login`.
- **Alta de admins:** no hay UI de invitación todavía — se usa
  `scripts/create-admin.mjs` (`node --env-file=.env.local scripts/create-admin.mjs email
  password`) que llama a `supabase.auth.admin.createUser()` con la service_role key.
  Primer admin creado: `wensllei@gmail.com`.
- **Tipos de Supabase:** `src/lib/supabase/database.types.ts` generado con
  `mcp__supabase__generate_typescript_types` y conectado a los 3 clientes
  (`createClient<Database>`). **Regenerar este archivo completo cada vez que cambie el
  esquema** (nueva migración) — no se actualiza solo.
- **Logo:** descargado de `https://inaciep.mx/n_images/LOGO.png` a `public/logo.png`,
  usado en login y en el header del dashboard. Colores de marca usados en la UI: navy
  `#0d1b42` (botones/acentos), gris slate de Tailwind para el resto.
- **CRUD de certificaciones construido** (primera entidad, porque bancos de preguntas y
  exámenes cuelgan de ella): listado (`/admin/certificaciones`), alta
  (`/admin/certificaciones/nueva`), edición (`/admin/certificaciones/[id]/editar`),
  activar/desactivar inline. Server Actions en
  `src/app/admin/(dashboard)/certificaciones/actions.ts`.
- **🔴 Gotcha importante, afecta CUALQUIER tabla nueva:** las tablas creadas por
  `apply_migration` en `0001_init.sql` no tenían GRANT de privilegios a nivel tabla para
  el rol `service_role`. RLS + `BYPASSRLS` (que sí tiene `service_role`) no sustituye el
  GRANT de Postgres — sin el GRANT, cualquier insert/select/update/delete desde el
  backend (que siempre usa `service_role`) falla con `permission denied for table X`
  (código Postgres `42501`), sin importar que la key sea válida. Se manifestó como un
  error genérico "No se pudo crear la certificación" en el form — la causa real solo se
  vio probando el insert directo por PostgREST con curl (`error 42501`, hint: "Grant the
  required privileges..."). **Solucionado de raíz** con
  `supabase/migrations/0002_grants_service_role.sql` (aplicada vía `apply_migration`):
  ```sql
  grant usage on schema public to service_role;
  grant select, insert, update, delete on all tables in schema public to service_role;
  grant usage, select on all sequences in schema public to service_role;
  alter default privileges in schema public
    grant select, insert, update, delete on tables to service_role;
  alter default privileges in schema public
    grant usage, select on sequences to service_role;
  ```
  El `alter default privileges` hace que **tablas futuras ya no necesiten este fix** —
  se aplican solas. Si en el futuro se ve otro "permission denied for table X" (42501)
  en una tabla nueva creada por una vía distinta a las migraciones normales, revisar
  esto primero.
- Falta descargar y guardar localmente el archivo `0002_grants_service_role.sql` en
  `supabase/migrations/` del repo (se aplicó directo vía MCP pero **aún no se ha
  escrito el archivo ni comiteado** — pendiente para la próxima sesión si no se hizo en
  esta).

## 7. Admin: bancos, exámenes, participantes, navegación (2026-08-05)

- **Bancos de preguntas** (`/admin/bancos`): CRUD completo + detalle por banco con lista
  de preguntas. Preguntas (`banco_items`) soportan `multiple` (A-D, respuesta correcta),
  `verdadero_falso`, `texto_libre` (calificación manual futura). Activar/desactivar en
  vez de borrar (igual criterio que certificaciones).
- **Importación masiva desde Excel** (`/admin/bancos/[id]/preguntas/importar`): pensada
  para cargas de 150-200 preguntas de un jalón. Usa `xlsx` — **instalado desde el CDN
  oficial de SheetJS** (`https://cdn.sheetjs.com/xlsx-latest/xlsx-latest.tgz`), NO desde
  el registro de npm (esa versión tiene una vulnerabilidad — prototype pollution/ReDoS —
  sin parche disponible ahí). Validación fila por fila compartida con el form individual
  vía `pregunta-schema.ts`; reporta qué filas fallaron y por qué sin bloquear las demás.
  Plantilla descargable en `/admin/bancos/[id]/preguntas/plantilla`. **Sin detección de
  duplicados** — subir el mismo archivo dos veces duplica las preguntas.
- **Exámenes** (`/admin/examenes`): CRUD con certificación, ventana de disponibilidad,
  # preguntas, tiempo, puntaje mínimo, intentos máximos, mensajes. El listado avisa si
  el pool de preguntas asignado es menor al `num_preguntas` configurado. **Modo prueba**:
  toggle + token de 32 bytes hex (mismo criterio que GIAO v8), regenerable. **Asignación
  de pool** (`/admin/examenes/[id]/preguntas`): checklist de preguntas activas de los
  bancos de esa certificación, agrupado por banco, con "seleccionar todas/ninguna" —
  guarda reemplazando `exam_items` por completo (delete + insert).
- **Participantes** (`/admin/participantes`): alta manual/edición (examen no editable
  tras crear), filtro por examen, columna de estado de pago y de
  credenciales/resultado. `src/lib/exam/credenciales.ts` centraliza
  `generarPassword()` (mismo alfabeto sin ambigüedades que GIAO v8: sin `I,O,l,0,1`) y
  `crearSesionSiNecesario()` (evita duplicar sesión sin iniciar para el mismo
  email+examen). Cortesías generan credenciales automático al crear; el resto tiene
  botón "Generar credenciales". Eliminar solo si el participante no tiene ninguna
  sesión (oculta el botón + valida de nuevo en servidor).
- **Navegación entre módulos** (pedido explícito del usuario — "la navegación no es la
  más adecuada"): barra persistente en el header (`nav-links.tsx`, Client Component con
  `usePathname` para resaltar la sección activa) con los 5 módulos. Logo ahora enlaza a
  `/admin`. Antes solo se podía "regresar" editando la URL a mano.
- **Gotcha de tipos recurrente:** cuando una función de parseo puede devolver `{error}`
  o un objeto de datos, usar un **tipo explícito con anotación de retorno**
  (`function f(...): DataType | {error: string}`), NUNCA `as const` en cada return por
  separado — rompe la inferencia de TypeScript contra los tipos estrictos de
  `supabase-js` (`RejectExcessProperties`) con errores confusos. Ver
  `certificaciones/actions.ts` (patrón correcto) vs. el primer intento en
  `bancos/actions.ts` y `preguntas/actions.ts` que hubo que corregir.

## 8. Email transaccional: código listo, envío bloqueado por incidente de seguridad externo (2026-08-05)

- **Decisión de proveedor:** el usuario decidió usar el **SMTP propio de INACIEP**
  (`mail.inaciep.mx`, cuenta `notificaciones@inaciep.mx`) en vez de Resend/Postmark —
  ya lo paga sin límites de envío, y es el mismo enfoque que usaba GIAO v8 (PHPMailer +
  SMTP del dominio). Instalado `nodemailer` (+ `@types/nodemailer`).
- **Código construido y listo, no depende de nada pendiente:**
  - `src/lib/email/transporter.ts` — cliente SMTP desde env vars.
  - `src/lib/email/plantillas/credenciales.ts` — HTML con marca INACIEP (usa el logo
    remoto `https://inaciep.mx/n_images/LOGO.png`, no hace falta inline).
  - `src/lib/email/enviar-credenciales.ts` — arma y manda el correo, soporta
    `EMAIL_BCC` (copia oculta, ej. a `contacto@inaciep.mx`).
  - Conectado en `participantes/actions.ts` vía `enviarCredencialesSiAplica()`: se
    dispara en cortesías (al crear) y en el botón "Generar credenciales"/"Reenviar".
    Marca `exam_sesiones.email_enviado = true` si el envío fue exitoso; nunca lanza
    (las credenciales igual quedan visibles en la UI del admin como respaldo).
  - `scripts/test-smtp.mjs` — utilidad de diagnóstico
    (`node --env-file=.env.local scripts/test-smtp.mjs [correo-destino]`).
  - `.env.local` ya tiene `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`,
    `EMAIL_FROM_NAME`, `EMAIL_FROM_ADDRESS`, `EMAIL_BCC`, `NEXT_PUBLIC_APP_URL`
    completados por el usuario (no repetir valores aquí).
- **🔴 Bloqueante externo, no es un bug del proyecto:** la conexión SMTP funciona
  (`transporter.verify()` exitoso, login aceptado), pero el correo de prueba nunca
  llegó. Diagnóstico vía cPanel → Track Delivery: la cuenta de correo
  **`jrubio@inaciep.mx` está comprometida** y mandaba spam en ráfaga (decenas de
  correos/minuto a Gmail/Yahoo/Hotmail sueltos) — agotó el límite de cPanel "max
  defers and failures per hour (100/100)" para **todo el dominio** `inaciep.mx`, así
  que ni siquiera nuestro correo de prueba pudo salir (se descarta cualquier saliente
  del dominio mientras el contador esté al tope).
  - Acción pendiente **del lado del usuario, fuera de este repo**: cambiar la
    contraseña de `jrubio@inaciep.mx`, revisar forwarders/filtros sospechosos en esa
    cuenta, pedirle a Neubox (hosting) que resetee el contador y evalúe activar "SMTP
    Restrictions" a nivel servidor. El usuario dijo explícitamente que no lo resolverá
    hoy — **no volver a preguntar por esto en cada sesión, solo retomar cuando el
    usuario avise que ya lo arregló.**
  - Una vez resuelto: correr `node --env-file=.env.local scripts/test-smtp.mjs
    wensllei@gmail.com` para confirmar antes de dar por bueno el envío real de
    credenciales a participantes.

## 9. Flujo público del examen (2026-08-05)

- Los participantes NO usan Supabase Auth. Identidad vía cookie httpOnly firmada con
  HMAC (`src/lib/exam/session-cookie.ts`, secreto en `EXAM_SESSION_SECRET`).
- `src/lib/exam/cargar-sesion-activa.ts`: helper compartido que aplica las reglas de
  redirección (sin cookie→login, sin iniciar→instrucciones, completada→fin, tiempo
  agotado→finaliza y manda a fin) — usado tanto por `/examen/pregunta` (page) como por
  sus Server Actions.
- `/examen/login` (lista de exámenes activos o login directo con `?exam=<id>`, soporta
  `modo_prueba` con `?token_prueba=`) → `/examen/instrucciones` (valida ventana, sortea
  el pool al comenzar) → `/examen/pregunta` (navegación libre, guardado individual,
  corrección automática multiple/verdadero_falso, cronómetro con el servidor como
  autoridad) → `/examen/fin` (mensaje genérico, nunca revela puntaje/aprobado).
- **Fix post-prueba manual real:** dejar en blanco la última pregunta de texto_libre y
  dar "Guardar y continuar" no hacía nada visible (sin otra pregunta sin responder a la
  cual saltar, se quedaba en el mismo lugar). Se agregó botón **"Responder más tarde"**
  (`formNoValidate` + Server Action `saltarPregunta` que no exige respuesta ni guarda
  nada) y un aviso verde cuando ya se respondió todo.
- Datos de prueba creados directo en la DB para validar el flujo (examen `id_exam=1`,
  sesión `id_sesion=1`, `prueba.flujo@example.com` / `Test1234x`) — reutilizados y
  reseteados varias veces durante la sesión; probablemente siguen ahí, limpiar antes de
  producción real.

## 10. Config avanzada de examen + reorganización de Participantes + módulo de
Resultados con certificación (2026-08-05)

Todo esto se hizo junto, a partir de 6 pedidos concretos del usuario tras probar el
flujo público. **Migración `0003_examen_config_y_resultados.sql`** (aplicada vía MCP y
guardada en el repo): agrega `examenes.auto_calificacion`, `examenes.orden_preguntas`
(`aleatorio`|`secuencial`), `exam_sesiones.resultado_notificado`.

1. **Participantes reorganizado bajo cada examen** (antes era `/admin/participantes`
   con un `<select>` de examen en el form — funcionaba, pero el usuario pidió que el
   examen se "filtre/seleccione" primero). Ahora vive en
   `/admin/examenes/[id]/participantes/*` (list/nuevo/editar/importar/plantilla), sin
   dropdown de examen en el formulario (viene implícito en la URL). El módulo viejo
   (`src/app/admin/(dashboard)/participantes/`) se borró por completo. El nav superior
   ya no tiene un ítem "Participantes" suelto — se entra desde cada fila de
   `/admin/examenes` (links "Participantes" y "Resultados" nuevos ahí).
   - **Importación de participantes desde Excel** (nombre + email únicamente), mismo
     patrón que la importación de preguntas: plantilla descargable, validación fila por
     fila, sin detección de duplicados.
   - **"Nuevo intento"**: a diferencia de "Generar credenciales"/"Reenviar" (que
     reutilizan la sesión sin iniciar existente vía `crearSesionSiNecesario`), este
     SIEMPRE crea una sesión nueva — para cuando el participante reporta un error y
     necesita repetir. No respeta `intentos_max` (override manual explícito del admin).
2. **Config de examen ampliada** (`examen-form.tsx` + `actions.ts`):
   - `orden_preguntas`: aleatorio (sorteo, default) o secuencial (mismo orden para
     todos, por `id_item` ascendente) — aplicado en `comenzarExamen`.
   - `auto_calificacion`: si está activa, al terminar el participante se
     aprueba/certifica/notifica de inmediato sin pasar por revisión manual en
     Resultados. **Bloqueada si el pool tiene alguna pregunta `texto_libre`** — se
     valida en 3 capas: (a) UI del formulario deshabilita el checkbox mostrando el
     motivo, (b) `updateExamen` la rechaza server-side si ya hay pool con texto_libre,
     (c) en la asignación de pool (`preguntas-checklist.tsx` + `setPoolPreguntas`) las
     preguntas texto_libre quedan deshabilitadas/filtradas si el examen ya tiene
     `auto_calificacion=true`.
3. **Módulo de Resultados** (`/admin/examenes/[id]/resultados`):
   - Una fila por **sesión/intento** (no agrupado por participante con acordeón como
     hacía GIAO v8 — simplificación consciente por tiempo, ver pendiente #10 arriba).
   - Aprobar/Desaprobar individual, selección múltiple + "Marcar seleccionados:
     Aprobado/No aprobado" — **marcar NUNCA envía correo**. Botón aparte **"Notificar
     aprobados por correo"** manda el email a TODOS los de este examen con
     `aprobado=true AND resultado_notificado=false` (no solo a los seleccionados en la
     tabla — así lo pidió el usuario explícitamente).
   - Detalle por sesión (`resultados/[sesionId]`): cada pregunta con la respuesta dada,
     corrección automática visible para multiple/verdadero_falso, y botones ✓/✗ para
     calificar manualmente cada `texto_libre` pendiente + atajo "Marcar todas
     correctas". Recalcula puntaje/aprobado en cada calificación
     (`recalcularPuntaje()`, refactorizado desde `finalizarSesion` para poder llamarse
     también post-hoc, no solo al cerrar el examen).
4. **Certificados** (`src/lib/exam/certificados.ts`):
   - `emitirCertificado()`: numeración correlativa por certificación
     (`serie_inicial` si es el primero, si no `max(numero_serie)+1`), vigencia 2 años.
     **Deduplicado por participante** (no por sesión): si el mismo `parent_part` ya
     tiene un certificado para esa certificación emitido desde OTRO intento, no genera
     uno nuevo — evita folios duplicados si alguien aprueba en más de un intento.
   - El folio se **asigna en el momento de marcar "Aprobado"** (individual o masivo),
     no al notificar — así ya está listo cuando se decida mandar el correo (pedido
     explícito del usuario, punto 6).
   - `src/lib/email/plantillas/aprobado.ts` + `enviar-aprobado.ts`: correo con el folio
     y vigencia. Comparte el bloqueante de la sección 8 (SMTP de INACIEP) — el código
     está listo pero no se ha podido probar el envío real todavía.
5. **Gotcha de tipos, otra vez:** `finalizarSesion()` tenía dos ramas con formas de
   retorno distintas (`{completado} | Row | null`), rompiendo la inferencia en
   `/examen/fin/page.tsx` al reasignar `sesion`. Fix: que TODAS las ramas devuelvan la
   fila completa (`select("*")`), nunca un subconjunto de columnas. Mismo tipo de bug
   que ya había pasado con `as const` en `bancos/actions.ts` — cuidado con funciones
   compartidas que puedan devolver formas distintas entre ramas.
6. **Verificado contra la API real de Supabase** (no solo build): la sintaxis de
   filtro anidado `exam_items?select=banco_items!inner(tipo)&banco_items.tipo=eq.X`
   (usada en `poolTieneTextoLibre`, `comenzarExamen`, y la página de editar examen)
   sí funciona vía REST — probado con curl contra el proyecto real antes de confiar en
   ella.

## 11. 4 fixes tras prueba real de Resultados (2026-08-05)

El usuario probó el módulo de Resultados de la sección 10 y reportó 4 cosas:

1. **"Nuevo intento" cambiaba la contraseña** — no debía. Fix en
   `examenes/[id]/participantes/actions.ts`: `crearNuevoIntento()` ahora busca la
   `password_exam` de la **primera** sesión del participante (`order by created_at asc
   limit 1`) y la reutiliza, en vez de llamar `generarPassword()`. Así el participante
   conserva siempre la misma contraseña entre intentos.
2. **"Ver respuestas" no mostraba nada** — **no era un bug**: se investigó con
   `execute_sql` directo y la sesión de prueba (`id_sesion=1`) tenía `aprobado=true`
   pero `iniciado_en=null` y `preguntas_json=null` — el usuario había probado el botón
   "Aprobar" de Resultados sobre una sesión que nunca se presentó de verdad (quedó así
   por un reset de datos de prueba de la sección 9). Se corrigió el dato de prueba
   manualmente (`UPDATE exam_sesiones ... ; INSERT INTO exam_respuestas ...`) para
   simular un intento real completo y así poder validar la pantalla. **Si en el futuro
   alguien reporta esto de nuevo, primero revisar `preguntas_json`/`iniciado_en` de la
   sesión antes de asumir que es un bug de la UI.**
3. **Exportar respuestas a Excel**: nueva ruta
   `/admin/examenes/[id]/resultados/exportar` (Route Handler, `xlsx`), una fila por
   pregunta respondida (participante, email, intento, pregunta, tipo, respuesta dada,
   respuesta correcta, si es correcta, puntaje de la sesión, aprobado). Botón "Exportar
   a Excel" en la página de Resultados.
4. **Certificados: renovar en vez de bloquear duplicado.** `lib/exam/certificados.ts`
   reescrito: si el participante (por cualquiera de sus intentos) ya tiene un
   certificado para esa certificación, ya NO se limita a devolverlo tal cual — lo
   **renueva** (`UPDATE fecha_emision, fecha_vigencia`, mismo `numero_serie`/folio). Si
   es la primera vez, se crea uno nuevo como antes. `marcarAprobado()` y
   `aprobarYNotificar()` no cambiaron su forma de llamar a `emitirCertificado()`, el
   comportamiento nuevo es transparente para ellos.

Datos de prueba actuales tras esta sesión: `id_sesion=1` (examen `id_exam=1`) ahora
tiene 3 `exam_respuestas` reales (multiple correcta, verdadero_falso correcta,
texto_libre sin calificar), `completado=true`, `puntaje=100`, `aprobado=true`. Hay
también una `id_sesion=2` vacía (sin iniciar) del mismo participante. Limpiar todo esto
antes de producción real.

## 12. Bloqueo de Aprobar/Desaprobar para sesiones sin iniciar (2026-08-05, noche)

El usuario vio en Resultados que se podía aprobar/desaprobar sesiones en estado "Sin
iniciar" (`iniciado_en IS NULL`, columna Resultado = "Pendiente") — no tiene sentido
calificar a alguien que nunca presentó. Corregido:

- `resultados/actions.ts` → `marcarAprobado()`: ahora rechaza (no-op + `console.error`)
  si `sesion.iniciado_en` es `null`. `marcarAprobadoMasivo()` hereda la protección
  automáticamente (llama a `marcarAprobado()` por cada id).
- `resultados-table.tsx`: checkbox deshabilitado y botones "Aprobar"/"Desaprobar"
  reemplazados por texto gris no-clicable cuando `!iniciado_en`, con `title` explicando
  por qué.
- `resultados/[sesionId]/page.tsx`: mismo criterio en la vista de detalle.
- **Importante:** el criterio es `iniciado_en IS NOT NULL`, **no** `completado`. Una
  sesión "En progreso" (empezó pero no terminó) SÍ se puede aprobar/desaprobar — el
  usuario fue explícito: "independientemente si lo terminó".
- Confirmado con el usuario que el punto de "no perder el avance si no termina" ya
  estaba resuelto por diseño desde la sección 9: cada respuesta se guarda con su propio
  upsert al momento de "Guardar y continuar", no hay guardado por lotes al final — no
  se tocó código para esto, solo se verificó que ya era así.

## 13. Email: causa raíz resuelta, pero el bloqueo del hosting no se levanta solo (2026-08-06)

- El usuario cambió la contraseña de `jrubio@inaciep.mx` la noche del 2026-08-05.
  **Confirmado con Track Delivery: el spam se detuvo por completo** — todos los envíos
  de `jrubio@inaciep.mx` quedaron fechados el 4 de agosto entre 14:57–14:59, ninguno el
  5 de agosto. La cuenta comprometida ya no es el problema.
- **Pero el bloqueo del dominio (`Domain inaciep.mx has exceeded the max defers and
  failures per hour (100/100)`) sigue activo casi 24h después**, afectando correo
  legítimo nuevo (`notificaciones@inaciep.mx`, `no-reply@inaciep.mx` — ambos con el
  mismo error hoy 5 de agosto). **Conclusión importante:** este límite de cPanel NO es
  una ventana móvil de 1 hora que se limpia sola — es un "Suspend Outgoing Email" que,
  una vez disparado, se queda activo hasta que alguien con acceso a **WHM** (nivel
  servidor, por encima del cPanel normal del usuario) lo reinicia manualmente. El
  usuario confirmó que no tiene acceso a WHM — hay que pedírselo al soporte del
  hosting (Neubox, según el SPF).
- Se le dio al usuario un mensaje de soporte listo para copiar/pegar pidiendo
  específicamente el reinicio del límite, explicando que la causa (cuenta comprometida)
  ya está resuelta.
- **Estado: esperando respuesta del hosting.** No hay nada más que hacer del lado del
  código — `scripts/test-smtp.mjs wensllei@gmail.com` sigue siendo la forma de
  reverificar en cuanto el usuario confirme que el hosting levantó el bloqueo. No
  seguir insistiendo en probar envíos mientras tanto, es ruido inútil contra el mismo
  bloqueo.

## 14. Endurecimiento de seguridad en Supabase (2026-08-06)

- **`rls_auto_enable()` resuelto.** Investigado con `pg_get_functiondef`: es una función
  `event_trigger` que Supabase agrega a todo proyecto nuevo (activa RLS automático al
  crear una tabla) — no viene de nuestras migraciones. El aviso WARN de `get_advisors`
  era básicamente un falso positivo: las funciones `event_trigger` no se pueden invocar
  directo vía RPC/PostgREST, solo las dispara el evento `CREATE TABLE`. Se revocó el
  `EXECUTE` de todas formas por higiene:
  - **Ojo con este gotcha:** el primer intento (`0004_endurecer_rls_auto_enable.sql`,
    `revoke ... from anon, authenticated`) **no funcionó** — el grant real estaba en el
    pseudo-rol `PUBLIC` (que todo rol hereda automáticamente), no en `anon`/`authenticated`
    directamente. Hubo que hacer `0005_revocar_public_rls_auto_enable.sql`
    (`revoke ... from public; grant ... to postgres;`). Verificado con
    `information_schema.routine_privileges` antes y después, y se confirmó que el event
    trigger sigue funcionando (`create table` de prueba → `relrowsecurity = true`).
- **"Leaked Password Protection" (HaveIBeenPwned) — bloqueado por plan.** El toggle
  "Prevent use of leaked passwords" en Authentication → Sign In/Providers → Email dice
  explícitamente *"Only available on Pro plan and above"* — no se puede activar en
  Supabase Free. Coherente con la decisión ya tomada de quedarse en Free por costo — no
  es un pendiente de acción, es una limitación conocida y aceptada del plan actual.
- **Aprovechado el mismo panel:** el usuario subió `Minimum password length` de `6` a
  `8` (gratis, sin restricción de plan) — mejora menor pero sin costo.

## 15. Email: FUNCIONANDO (2026-08-06)

El hosting (o el paso del tiempo con la causa ya resuelta) liberó el bloqueo del
dominio. `node --env-file=.env.local scripts/test-smtp.mjs wensllei@gmail.com`
llegó **directo a la bandeja de entrada** de Gmail (no spam) — buena señal de
reputación del dominio/SPF/DKIM/DMARC. **El envío real de correos de la app
(credenciales y notificación de aprobación) ya no está bloqueado.** Pendiente:
probar el flujo real dentro de la app (no solo el script de prueba) — generar
credenciales a un participante real y confirmar que llega con el diseño de marca.

## 16. Rediseño de certificados: formato real INACIEP (2026-08-06)

El usuario compartió el formato real de folio usado por INACIEP (y una hoja de
cálculo con datos reales de `detalle_user_titulacion` de GIAO) — muy distinto del
formato genérico `PREFIJO-00001` que se había construido en la sección 10.

- **Formato real:** `prefijo/tipo_estudiante-año/numero_serieSede`, con
  `numero_serie` a 3 dígitos. Ej.: `FIOC/R-2021/001MX`. Tras recertificar:
  `FIOC/R-2026/001MX-R2026` (año se actualiza, se agrega sufijo `-R{año}`).
- **Esquema rediseñado a propuesta del usuario** — dos tablas en vez de una
  (migración `0006_certificados_folio_y_eventos.sql`, **aplicada manualmente
  por el usuario vía SQL Editor de Supabase** porque el MCP se desconectó a
  media sesión y no volvió a conectar en lo que quedaba de la sesión):
  - `certificados` = folio maestro, UNO por participante+certificación
    (`unique(parent_cert, parent_participante)`). `numero_serie` no cambia
    nunca una vez asignado — es el correlativo por certificación
    (`serie_inicial` si es el primero, si no `max+1`, igual que antes).
  - `certificado_eventos` = cronología, una fila por cada emisión o
    recertificación (`tipo_evento`: `certificacion` | `recertificacion`).
    **`numero_serie` NO vive en esta tabla ni es su llave** — solo referencia
    a `certificados` por FK (`parent_certificado`) — así lo pidió el usuario
    explícitamente para poder repetir eventos sin chocar con una PK.
  - El año y el sufijo `-R{año}` del folio se calculan del evento MÁS
    RECIENTE de `certificado_eventos`, no de la tabla maestra.
  - Campos confirmados con el usuario: `condicion` (true=Activo,
    false=Inactivo — **falta UI para poder desactivarlo manualmente,
    solo existe la columna**), `tipo_estudiante` y `sede` (snapshot al
    emitir, mismo criterio que `prefijo`).
- **`lib/exam/certificados.ts` reescrito por completo:**
  - `emitirCertificado()`: idempotente por sesión (no duplica evento si se
    llama dos veces para el mismo intento — chequea si ya existe un evento
    con ese `parent_sesion` antes de insertar uno nuevo). Detecta primera
    emisión vs. recertificación según si el participante ya tiene folio
    para esa certificación (sin importar la sesión).
  - Nuevos helpers: `folioCertificado()`, `fechaVigenciaActual()` (antes
    vivía en la columna `certificados.fecha_vigencia`, ahora hay que sacarla
    del último evento), `cronologiaTexto()` (arma `"C2021, R2023"` a partir
    de los eventos, para mostrar en el admin — no se guarda como texto,
    se calcula), `obtenerCertificadoDeSesion()` (busca el certificado a
    través de `certificado_eventos.parent_sesion`, ya que `certificados` ya
    no tiene esa columna directamente).
  - Todos los callers actualizados: `finalizar.ts` (`aprobarYNotificar`),
    `resultados/actions.ts` (`marcarAprobado`), `resultados/[sesionId]/page.tsx`
    (ahora también muestra la cronología si hay más de un evento, y
    "(Inactivo)" si `condicion=false`).
- **Tipos de `database.types.ts` escritos a mano** (no se pudo regenerar vía
  MCP, seguía desconectado) — si se reconecta el MCP en el futuro, regenerar
  con `mcp__supabase__generate_typescript_types` para confirmar que coincide
  exactamente con lo que quedó en la DB real.
- **Pendiente:** construir la UI para alternar `condicion` (activar/desactivar
  un certificado manualmente) — la columna existe, el toggle no.
- **Datos de prueba:** la tabla `certificados` vieja se **borró por completo**
  (`drop table cascade`) al aplicar la migración — cualquier folio de prueba
  anterior desapareció. Hay que volver a aprobar al participante de prueba
  para generar un folio con el formato nuevo y confirmar que se ve bien en
  Resultados y en el correo de notificación.

## 17. Import histórico FIOC, toasts globales, banco/examen independiente, 2FA, Vercel y editor de texto (2026-08-07)

Varias sesiones seguidas el mismo día, resumidas aquí porque nunca se fue
documentando en el momento (quedó pendiente desde la sección 16).

**Certificados — import histórico y terminado de la UI:**
- Import real de los **339 certificados históricos de FIOC** desde el dump
  `detalle_user_titulacion` de GIAO (migraciones `0007`-`0009`): folio maestro
  con `nombre`/`email` directos en la fila (`parent_participante` y
  `certificado_eventos.parent_sesion` ahora opcionales, para historial sin
  cuenta ni examen en este sistema). La numeración de FIOC en este sistema
  continúa desde el **340** en adelante.
- Listado de certificados completo: global (`/admin/certificados`) y por
  certificación (`/admin/certificaciones/[id]/certificados`, con el nombre de
  la certificación ahora clickeable desde el listado) — folio, fecha de
  emisión, vigencia, estado (Vigente/Vencido en rojo), export a Excel.
- **Toggle de `condicion`** (pendiente desde la sección 16): ya se puede
  activar/desactivar un certificado manualmente desde la insignia
  Activo/Inactivo en ambos listados.
- **Vista previa obligatoria antes de aprobar en lote**: seleccionar
  participantes → `/resultados/revisar` (folio previsto, nombre, email, tipo,
  proceso Nueva certificación/Recertificación) → exportar a Excel (para
  diseño/imprenta) o confirmar. Se quitó la aprobación/desaprobación
  individual — todo pasa por seleccionar + revisar + confirmar.
- **Resultados agrupados por participante**: acordeón (una fila resumen por
  persona, con todos sus intentos desplegables) en vez de una fila plana por
  cada intento con el nombre repetido.

**Banco de preguntas independiente de certificación (migración `0011`):**
- `bancos_preguntas` **ya no tiene `parent_cert`** — un banco es solo nombre +
  preguntas (crear una por una o importar Excel), sin certificación asociada.
- `examenes.parent_banco` (nuevo, obligatorio): el banco de preguntas se elige
  **explícitamente al crear el examen**, ya no se infiere por "bancos que
  comparten la certificación del examen". `parent_cert` en `examenes` se
  mantiene aparte — sigue siendo lo que define folio/prefijo del certificado.
  Cambiar de banco al editar un examen limpia el pool anterior (`exam_items`)
  y manda de vuelta a "Asignar preguntas".
- No se puede crear un examen si el banco elegido no tiene preguntas activas.

**Sistema de notificaciones (toast) global:**
- `ToastProvider`/`Toaster` (esquina inferior derecha, verde/rojo), montado en
  el layout raíz. `FormActionState` + hook `useFormToast` para conectar
  create/update/import de Certificaciones, Bancos, Exámenes, Participantes y
  Resultados — antes muchas de estas acciones hacían `redirect()` sin nunca
  devolver el éxito al cliente, dando la sensación de que "no pasó nada".

**Eliminar (con guardas para no perder datos reales):**
- Certificaciones (bloqueado si tiene exámenes/certificados asociados),
  bancos de preguntas (bloqueado si algún examen lo usa), preguntas
  (bloqueado si ya hay respuestas reales), exámenes (bloqueado si algún
  participante ya inició/completó un intento).

**Validación de `fecha_fin` del examen:**
- El bloqueo real ya existía en el server action que arranca el examen y en
  `/examen/instrucciones`. El hueco real estaba en `/examen/login`: no
  filtraba por fecha, así que un examen vencido seguía apareciendo en
  "Exámenes disponibles" y su link directo mostraba el formulario de login.
  Ya se corrigió (el modo prueba con token se sigue saltando la fecha, a
  propósito).

**2FA (Google Authenticator / TOTP) para el panel admin:**
- `/admin/seguridad`: activar/desactivar TOTP (QR + código de 6 dígitos) vía
  `supabase.auth.mfa` (`enroll` / `challengeAndVerify` / `unenroll`).
- `/admin/mfa/verificar`: paso de verificación tras el login si el admin ya
  tiene un factor verificado.
- Middleware y `requireAdmin()` exigen `aal2` antes de tocar cualquier ruta o
  Server Action protegida — **opcional por cuenta**, no rompe a quien no lo
  haya activado (Supabase solo exige `aal2` si el usuario tiene un factor
  TOTP verificado; si nunca activó nada, sigue en `aal1` sin bloqueo).
- Usuario admin creado: `capacitacion@inaciep.mx` (contraseña entregada aparte,
  no en este archivo).

**Deploy a Vercel — ya está en producción:**
- Cuenta Vercel creada con correo de la oficina, equipo "Arcano Empresarial".
- Repo `wensllei/examenes-giao` importado, variables de entorno cargadas
  (pegando el `.env.local` completo vía "o pegue el contenido del archivo
  .env" — el diálogo de "Importar .env" abre Finder y `.env.local` es un
  archivo oculto, mejor evitarlo).
- **Gotcha real**: el nombre del proyecto y el dominio parecían tener acento
  (`exámenes-giao` en vez de `examenes-giao`) en varias pantallas de Vercel —
  **era el traductor automático del navegador** "corrigiendo" el texto en
  pantalla, no un dato real. Se confirmó desactivando la traducción del sitio.
- Dominio de producción: **`https://examenes-giao.vercel.app`**.
- `SMTP_PASSWORD` en Vercel va **sin** el escape de `\$` que tiene
  `.env.local` (esa escapada es solo para el `dotenv-expand` que usa Next.js
  al leer el archivo local; Vercel inyecta el valor tal cual).
- `NEXT_PUBLIC_APP_URL` = `https://examenes-giao.vercel.app` (sin slash
  final), agregada después del primer deploy + redeploy.
- **Flujo de aquí en adelante**: seguimos desarrollando y probando local;
  cada `git push` a `main` dispara un deploy automático a producción en
  Vercel. Variables de entorno nuevas hay que agregarlas a mano ahí y
  redesplegar — no se sincronizan solas desde `.env.local`.

**Editor de texto enriquecido (negrita/viñetas):**
- `src/components/rich-text/rich-text-field.tsx` (edición, `contentEditable`
  + `document.execCommand` para negrita/lista — deprecado pero funcional en
  todos los navegadores, se evitó meter una librería de editor completa para
  solo dos botones) y `rich-text-content.tsx` (visualización, con
  `sanitizeRichText()` en `src/lib/sanitize-rich-text.ts` — sanitizador por
  lista blanca, no es para HTML arbitrario de terceros sino defensa en
  profundidad ya que el contenido siempre lo escribe un admin autenticado).
- Aplicado en: descripción de certificación, descripción de banco, y
  `cert_descripcion`/`msg_inicio`/`msg_fin` de examen. El valor se sigue
  guardando en la misma columna `text` de siempre (ahora con HTML simple en
  vez de texto plano) — **no hubo migración de esquema**.
- De paso se corrigió que `cert_descripcion` se capturaba en el form del
  examen pero **nunca se mostraba en ningún lado** — ahora se ve en
  `/examen/instrucciones`, debajo del título del examen.

**Examen — botón "Terminar examen":**
- El salto de preguntas y volver a las saltadas **ya existía** (el grid de
  números arriba de cada pregunta y el botón "Responder más tarde" ya lo
  resolvían) — no hizo falta construirlo de nuevo.
- Lo que sí faltaba: el botón se veía como texto plano. Ahora
  `<FinalizarButton destacado={todasRespondidas} />` se muestra como botón
  real siempre, y cuando ya se respondieron todas las preguntas cambia a un
  botón verde grande y evidente.

### Pendiente: sistema multi-tenant (visión a futuro, NO empezado)

El usuario planea eventualmente adaptar este sistema para que sea
**multi-tenant** (varios clientes/organizaciones usando la misma plataforma,
cada uno con sus propios exámenes/certificaciones/participantes aislados),
inspirado en las funciones de **easy-lms.com**
(https://www.easy-lms.com/es/funciones) — una plataforma de LMS/exámenes
comercial. Todavía no se ha diseñado el enfoque (nueva tabla `tenants` +
`parent_tenant` en las tablas existentes, vs. un proyecto Supabase por
cliente, vs. schemas separados; RLS por tenant en vez de bypass total vía
service_role como ahora). **No tocar nada de esto sin que el usuario lo pida
explícitamente** — por ahora es solo la dirección a largo plazo, el sistema
sigue siendo de un solo cliente (INACIEP).

Ver también un repo aparte ya creado para explorar esto como producto:
`wensllei/evalua-saas` (privado, vacío por ahora — directorio local
`~/Desktop/evalua-saas`). Decisión tomada el 2026-08-11: el pivote a SaaS
multi-tenant se construye ahí, NO en `examenes-giao`, precisamente porque
`examenes-giao` es un sistema de un solo cliente en producción real y no se
debe arriesgar mientras se experimenta con la reescritura multi-tenant.

## 18. Módulo de encuestas, fixes de producción y visión de plataforma de cursos (2026-08-08 a 2026-08-13)

**Módulo de encuestas (`/admin/encuestas`, público en `/encuesta/[slug]`):**
- Independiente del motor de exámenes — tablas propias `encuestas`,
  `encuesta_preguntas`, `encuesta_sesiones`, `encuesta_respuestas`
  (migraciones `0013`, `0014`).
- Acceso público **sin login**: cada encuesta tiene un slug aleatorio
  (`randomBytes(6).toString("base64url")`) que arma su URL — "Regenerar
  link" invalida el anterior. Respuestas **anónimas** (sin tabla de
  participantes, solo `encuesta_sesiones` con cookie firmada propia,
  `src/lib/encuestas/session-cookie.ts`, separada de la del examen).
- 5 tipos de pregunta: texto libre, opción múltiple, escala (1-5 o 1-10),
  sí/no, e **imagen** (el encuestado sube una foto como respuesta). Cada
  pregunta también admite una imagen propia que adjunta el admin (ej. "¿qué
  opinas de este empaque?").
- Formulario de respuesta de **una sola página** (todas las preguntas
  juntas, sin paginar como en exámenes) — decisión deliberada por
  simplicidad, es el patrón típico de encuestas.
- Ventana de disponibilidad opcional (`fecha_inicio`/`fecha_fin`, a
  diferencia del examen donde es obligatoria — una encuesta sin fechas
  queda abierta indefinidamente).
- Resultados agregados en `/admin/encuestas/[id]/resultados`: barras de
  conteo (opción múltiple/sí-no), promedio (escala), lista de texto libre,
  galería de miniaturas (imagen).

**Fixes de producción encontrados con uso real:**
- **Body size limit de Server Actions**: Next.js limita a 1MB por defecto;
  cualquier subida de imagen (examen, pregunta de encuesta, respuesta tipo
  imagen) con una foto de celular normal fallaba con
  `Error: Body exceeded 1 MB limit.`. Subido a 10mb en `next.config.ts`
  (`experimental.serverActions.bodySizeLimit`).
- **Zona horaria**: todas las fechas se formateaban en el servidor sin
  `timeZone` explícito — Vercel corre en UTC, así que se veían horas
  desfasadas respecto a México. Se agregó `timeZone: "America/Mexico_City"`
  en las 9 vistas/plantillas que formatean fechas (exámenes, participantes,
  resultados, certificados, exportaciones a Excel, correos).
- **Seguimiento del correo de credenciales**: `exam_sesiones` ganó
  `email_enviado_en` (fecha real de envío) y `email_visto_en`/
  `email_visto_count` (pixel de seguimiento 1x1 en
  `/api/email/pixel/[idSesion]`, migración `0012`) — aproximado, no es
  confirmación de entrega real (eso requeriría migrar de SMTP propio a un
  proveedor transaccional con webhooks, ver nota en la conversación).
- **Gmail autolinkeaba el correo** en la caja de credenciales (texto azul
  subrayado rompiendo el diseño oscuro) — se inserta `&#8203;` junto al `@`
  para que el patrón de detección de Gmail no lo reconozca como email.
- **Directorio público de exámenes eliminado**: `/examen/login` sin
  `?exam=ID` listaba TODOS los exámenes activos a cualquier visitante
  anónimo — incluía exámenes de prueba y, más grave, exponía el catálogo
  completo (útil para un participante real que ya terminó el suyo y no
  debería ver otros exámenes/cohortes). Ahora sin `?exam=ID` solo muestra un
  mensaje pidiendo el link del correo.
- **Contraseña duplicada en "nuevo intento"**: reutilizaba la contraseña del
  primer intento en vez de generar una nueva, lo que dejaba dos sesiones con
  el mismo email+password y rompía el login (`.maybeSingle()` fallaba al
  encontrar dos filas). Ahora genera una contraseña nueva por intento.
- **iCloud sigue siendo un riesgo recurrente**: además de los archivos
  duplicados `"nombre 2.ext"` (conflictos de sync), esta vez iCloud
  **evictó binarios nativos** de `node_modules` (`lightningcss`,
  `@next/swc-darwin-x64`), dejando placeholders `.icloud` — rompía el build
  con errores de módulos no encontrados que no tenían nada que ver con el
  código. Se resuelve con `rm -rf node_modules && npm install`. Sigue
  pendiente decidir si mover el proyecto fuera de `~/Desktop` o desactivar
  "Optimizar almacenamiento" de iCloud para esta carpeta.

### Pendiente: plataforma de cursos (diapositivas/video) — visión a futuro, NO empezado

**Petición del usuario (2026-08-13):** que la plataforma permita subir un
curso en diapositivas o video para que la comunidad de participantes lo vea
— es decir, pasar de "exámenes/encuestas puntuales" a un componente de
**LMS con contenido bajo demanda y usuarios recurrentes conectados**.

Esto cambia supuestos de arquitectura de fondo que hoy están optimizados
para el caso contrario (sesiones cortas, anónimas o de un solo uso). Cuadro
comparativo:

| Dimensión | Hoy (exámenes/encuestas) | Plataforma de cursos (video/diapositivas) |
|---|---|---|
| **Patrón de uso** | Sesión corta, una sola vez por examen/encuesta (minutos) | Sesión recurrente, el mismo usuario vuelve varias veces a ver contenido (horas acumuladas) |
| **Identidad** | Credenciales de un solo uso por examen (email+password generados), o totalmente anónimo (encuestas) | Requiere **cuenta persistente real** (signup/login, "mis cursos", progreso guardado) — no existe hoy |
| **Concurrencia** | Baja — decenas de personas presentando un examen en una ventana de días | Alta y sostenida — cientos/miles viendo video al mismo tiempo o en cualquier momento |
| **Tamaño de contenido** | KB-MB (preguntas de texto, imágenes sueltas) | GB (video) — cambia todo el modelo de almacenamiento/entrega |
| **Almacenamiento actual** | Supabase Storage (bucket público, `examenes-imagenes`/`encuestas-imagenes`) — perfecto para imágenes chicas | Supabase Storage **no está pensado para servir video a escala** (sin streaming adaptivo, cobra egress por GB) |
| **Entrega de contenido** | Descarga directa de imagen/PDF vía CDN de Supabase | Necesita **streaming real** (HLS/DASH) vía un servicio dedicado (Mux, Cloudflare Stream, Bunny Stream) o al menos CDN de video — servir un `.mp4` gigante directo revienta timeouts y ancho de banda |
| **Base de datos** | Pocas conexiones concurrentes, queries puntuales | Progreso por usuario/lección, marcas de "visto", posiblemente comentarios — más escritura constante, requiere pooling (Supabase ya lo maneja, pero hay que dimensionar el plan) |
| **Hosting (Vercel)** | Funciones serverless cortas, encajan bien con el plan actual | Sigue funcionando para la app/API, pero el video **nunca debe pasar por las funciones de Vercel** (limita tamaño de respuesta y cobra por duración de ejecución) — el video vive en el servicio de streaming, la app solo orquesta permisos/progreso |
| **Costos** | Bajos, predecibles (Supabase Free/Pro + Vercel Hobby/Pro alcanzan hoy) | Suben de orden de magnitud: almacenamiento de video + ancho de banda de streaming son el costo dominante, no la base de datos |
| **Complejidad** | Moderada (lo que ya existe) | Alta: nuevo módulo de cursos/lecciones, reproductor de video, tracking de progreso, sistema de cuentas real, y decidir si esto vive en `examenes-giao` o en el pivote multi-tenant (`evalua-saas`) |

**No se ha decidido nada todavía** — ni el proveedor de video, ni si esto se
construye sobre `examenes-giao` (agregando cuentas de usuario reales, algo
que hoy no existe) o directamente sobre `evalua-saas` (que de por sí ya
apunta a ser multi-tenant y con más módulos tipo Easy LMS). **No tocar nada
de esto sin que el usuario lo pida explícitamente** — es visión a largo
plazo, documentada aquí para no perderla.

**Actualizaciones de planes/servicios — solo el día que se decida avanzar,
no antes:**

Mientras el sistema siga siendo exámenes + encuestas puntuales (lo actual),
el plan gratuito/básico de Vercel y Supabase alcanza sin problema — no hay
nada que contratar por esto todavía. Cuando arranque el módulo de cursos, en
este orden:

1. **Servicio de video (el gasto nuevo más grande, y el primero a contratar)**
   — no se puede improvisar con Supabase Storage. Opciones: **Mux** o
   **Cloudflare Stream** (más simples de integrar, cobran por minuto
   almacenado + reproducido, sin plan fijo), o **Bunny Stream** (más barato,
   buen soporte HLS). Es una cuenta/factura aparte de Vercel/Supabase.
2. **Supabase: Free → Pro (~$25 USD/mes)** — el plan Free pausa el proyecto
   por inactividad, limita conexiones a la DB y el egress/almacenamiento.
   Se vuelve necesario en cuanto haya cuentas de usuario reales con
   progreso guardado.
3. **Vercel: evaluar Pro (~$20 USD/mes) solo si el tráfico lo justifica** —
   Hobby sigue sirviendo para la app/API mientras el video vive en el
   servicio de streaming (nunca en funciones de Vercel). Se decide con datos
   de uso real, no de antemano.
4. **Lo que no es un plan que se contrata sino desarrollo**: el sistema de
   cuentas de usuario persistentes (signup/login/"mis cursos") no existe
   hoy — sin eso, ningún plan de infraestructura resuelve nada.

Recomendación de orden: validar primero con un puñado de videos reales en el
nivel gratuito/de prueba de Mux o Cloudflare Stream, para conocer el costo
real por video, antes de mover Supabase a Pro y comprometerse con planes
pagos en cascada.

## 19. Validador público de certificados con QR, código OTP y firma de integridad (2026-08-21 a 2026-08-22)

**Validador (`/validar`, `/validar/[codigo]`):**
- `certificados.codigo_validacion` (UUID no adivinable, migración `0015`) —
  el QR impreso en el certificado físico apunta a `/validar/[codigo]`.
- `/validar` (búsqueda pública): acepta **solo** el código UUID (directo, sin
  gate) o un **correo electrónico**. A propósito NO se puede buscar por
  folio ni por número de certificado — ambos son enumerables (numero_serie
  es un entero secuencial chico, el folio sigue un patrón predecible) y
  hubieran permitido recorrer el catálogo completo de nombres sin saber nada
  de nadie de antemano.
- Búsqueda por correo: **sí confirma si el correo tiene o no un certificado**
  (decisión explícita del usuario — INACIEP emite certificados de muchos
  temas/cátedras, "tiene uno" no es un dato sensible), pero el **nombre y
  detalle solo se muestran después de un código OTP de 4 dígitos** enviado a
  ese correo (tabla `validacion_otp`, migración `0016`) — expira a los 10
  min, se invalida tras 5 intentos fallidos, un solo uso.
- Búsqueda por código/QR (`/validar/[codigo]`): **sin OTP** — se decidió
  explícitamente que quien tiene el código (impreso en el certificado físico
  o escaneado del QR) ya tiene acceso legítimo a los datos, se muestra
  directo. (Se probó una versión con OTP también para este flujo y se
  revirtió a pedido del usuario — el caso de uso real es un tercero, ej. un
  empleador, verificando el certificado de alguien más sin acceso al correo
  de esa persona.)
- Rediseño formal del validador con look institucional (borde doble, logos
  de INACIEP + GIAO, tipografía serif, sello circular ✓/✕) — incluye
  `public/logo-giao.png`, recompuesto con Python/Pillow (ícono a la
  izquierda, texto a la derecha en vez de abajo) a partir del logo original
  del cliente.

**Firma de integridad — "Nivel 1" (`src/lib/exam/firma-certificado.ts`, migración `0017`):**
- HMAC-SHA256 (env var `CERTIFICADO_FIRMA_SECRET`, ya generada y en
  `.env.local` — falta agregarla a Vercel) calculado sobre los campos clave
  del folio (nombre, correo, prefijo, numero_serie, tipo, sede, condición,
  certificación, participante ligado), guardado en `certificados.firma_integridad`.
- Se recalcula automáticamente en `emitirCertificado()` (emisión y
  recertificación), `actualizarCertificado()` (edición manual) y
  `toggleCondicionCertificado()` (activar/desactivar) — cualquier cambio
  hecho A TRAVÉS de la app queda firmado correctamente.
- El validador (`/validar/[codigo]`) recalcula la firma con los datos
  ACTUALES de la fila y la compara contra la guardada — si no coinciden,
  muestra un aviso "⚠ los datos no coinciden con su firma original", pensado
  para detectar edición DIRECTA en la base de datos por fuera de la app (ej.
  con credenciales de Supabase comprometidas).
- Filas sin `firma_integridad` (null) no se marcan como alteradas — se
  necesita un backfill (`/private/tmp/.../backfill-firmas.mjs` en esta
  sesión, no versionado en el repo) para firmar los 339 certificados
  históricos existentes antes de este cambio.
- **Importante**: `CERTIFICADO_FIRMA_SECRET` debe ser **exactamente el
  mismo valor** en local y en Vercel — si no, el validador va a marcar como
  "alterados" certificados que en realidad están bien.

### Pendiente: firma digital real / PKI — "Nivel 2" (visión a futuro, NO empezado)

Lo de arriba (Nivel 1) es un sello de integridad **interno**: solo el propio
servidor de INACIEP puede calcularlo y verificarlo (usa una llave secreta
que nunca sale del backend). Sirve para detectar alteración de datos por
fuera de la app, pero **no tiene valor legal/notarial** — un tercero (un
tribunal, otra institución, un abogado) no puede verificar la firma de forma
independiente, tendría que confiar ciegamente en que INACIEP no mintió.

Una firma digital "de verdad" (equivalente a un PDF firmado que Adobe
reconoce, o a un CFDI del SAT) necesita:

1. **Un par de llaves criptográfico real** (pública/privada — RSA o
   ECDSA/Ed25519). La llave privada firma, la llave pública (publicada,
   cualquiera la puede usar) verifica — sin depender de confiar en el
   servidor de INACIEP.
2. **Idealmente, un certificado de firma emitido por una autoridad
   certificadora (CA) reconocida** — le da validez legal/reconocimiento a
   la llave pública (si no, es una firma "auto-firmada": criptográficamente
   válida, pero sin respaldo de un tercero de confianza). Tiene costo y
   requiere renovación periódica (ej. anual). Alternativas a explorar:
   proveedores comerciales de firma electrónica (DocuSign, Adobe Sign,
   Sectigo/GlobalSign para certificados de firma de documentos), o — si
   aplica al tipo de institución — la e.firma del SAT (más pensada para
   trámites fiscales/gubernamentales que para certificados educativos, hay
   que confirmar si aplica al caso de INACIEP).
3. **Firmar el documento o los datos**, dos enfoques posibles:
   - Firmar el **PDF del certificado** (si se emite como PDF) con una
     librería como `node-signpdf` — el resultado es un PDF que Adobe
     Reader u otro visor reconoce como "firmado digitalmente", con la
     identidad del firmante visible.
   - Firmar el **payload de datos** que representa al certificado (ej. un
     JSON con nombre/folio/vigencia) usando un estándar como JWS (JSON Web
     Signature) — el QR podría codificar ese payload firmado directamente,
     permitiendo verificación **sin conexión a internet** (no depende de
     que `/validar` esté disponible), a costa de un QR más pesado y de que
     revocar un certificado ya no sea tan simple como cambiar `condicion`
     en la base de datos (el payload firmado ya está "suelto" en el mundo).
4. **Publicar la llave pública** en un lugar verificable (ej. un endpoint
   `/.well-known/` del sitio, o un directorio de la CA) para que cualquiera
   pueda validar sin confiar ciegamente en INACIEP.

**No tocar nada de esto sin que el usuario lo pida explícitamente** — es
visión a largo plazo. El Nivel 1 ya cubre el caso de uso inmediato
(detectar tampering interno); el Nivel 2 es una decisión institucional/legal
tanto como técnica (elegir y pagar una CA, decidir el formato del
documento firmado), no solo código.

**Instituciones validadoras (logos + texto de atribución) — (2026-08-22):**

Cada certificación puede tener una o más instituciones que la validan
conjuntamente (hoy: INACIEP y GIAO, en ambas certificaciones existentes;
a futuro se podrán agregar más sin tocar código). Tabla nueva
`certificacion_instituciones` (migración `0018_instituciones_validadoras.sql`):
`id_institucion`, `parent_cert` (FK a `certificaciones`, cascade), `nombre`,
`logo_url`, `orden`. Bucket público `certificaciones-logos` para las imágenes.

- **Admin** (`/admin/certificaciones/[id]/instituciones`, enlazado como
  "Logos" desde la lista de certificaciones): agregar institución (nombre +
  logo), eliminar, reordenar con ↑/↓ (sin drag-and-drop — intercambia el
  campo `orden` con la fila adyacente). Sin ninguna institución configurada,
  el validador no muestra logos ni el párrafo de atribución (ver abajo).
- **Validador (`/validar/[codigo]`)**: la fila de logos en el encabezado y
  el párrafo "Validación emitida [conjuntamente] por **X**, **Y** y **Z**."
  ahora se arman dinámicamente a partir de esta tabla, filtrando por
  `parent_cert` del certificado consultado y ordenando por `orden`. Si no
  hay instituciones configuradas para esa certificación, cae de vuelta al
  logo fijo de INACIEP (`/logo.png`) y no muestra el párrafo.
- Los nombres se muestran en **negrita**; el resto del párrafo (incluyendo
  "conjuntamente" cuando hay más de una institución) se mantiene igual que
  antes.

**Código de validación (UUID) embebido en la imagen del QR — (2026-08-22):**

El PNG del QR (`generarQrConCodigoPng()` en `src/lib/qr.ts`) ahora incluye,
dentro de la misma imagen, el UUID de validación impreso como texto
centrado justo debajo del QR (imagen final 500×550px: 500×500 el QR +
50px la franja de texto, monoespaciado). Antes el equipo de diseño tendría
que escribirlo a mano al armar el certificado físico — con esto el UUID
queda "soldado" a la imagen y no depende de que alguien lo copie bien (o de
que asignen el QR correcto pero el código incorrecto a mano). Tanto la
descarga individual (modal en `/admin/certificados`) como la descarga
masiva en ZIP usan esta misma función — no hay ninguna ruta que siga
generando el QR "pelón" (sin código) para certificados.

## 20. Módulo Cursos — diplomas PDF automáticos, flujo manual (2026-09-07)

**No confundir con la "plataforma de cursos" (video/diapositivas) descrita
como visión a futuro en la sección 18** — esto es algo mucho más chico y ya
construido: un curso simple (sin video, sin lecciones) cuyo único
propósito es generar diplomas en PDF con el nombre del participante
impreso automáticamente. Completamente independiente del sistema de
certificaciones/certificados (esos se siguen imprimiendo físicamente).

**Alcance de esta entrega — solo el flujo MANUAL** (confirmado con el
usuario): un curso no tiene examen asociado; el admin agrega participantes
a mano o por Excel, selecciona a quién generarle diploma, y lo descarga.
**Explícitamente fuera de esta entrega** (documentado para no perderlo, no
empezar sin que el usuario lo pida): emisión automática de diploma cuando
un examen ligado a un curso se aprueba — requeriría volver opcional
`examenes.parent_cert` (hoy `NOT NULL`) y tocar `marcarAprobado`/
`aprobarYNotificar`/la vista "Revisar antes de aprobar", con riesgo real
de afectar el flujo de certificados ya en producción.

**Modelo de datos** (migración `0019_cursos_diplomas.sql`):
- `plantillas_diploma`: el PDF en blanco (bucket público
  `plantillas-diploma`, sin datos personales) + 4 cajas en puntos PDF
  (`caja_nombre` obligatoria, `caja_titulo`/`caja_fecha`/`caja_qr`
  opcionales) guardadas como `jsonb {x,y,ancho,alto}`. Reutilizable entre
  varios cursos — solo cambia el título del curso y el nombre de cada
  participante.
- `cursos`: título, descripción, `parent_plantilla`, y
  `validado_por_inaciep` (boolean) — si está activo, cada diploma emitido
  lleva un `codigo_validacion` UUID propio + QR impreso + aparece en
  `/validar`; si no, se genera sin nada de eso.
- `curso_participantes`: nombre/email/notas, sin los campos de pago/estado
  de examen que sí tiene `participantes` (cursos no cobran ni toman examen
  en esta entrega).
- `diplomas`: snapshot al momento de emitir (`nombre_impreso`,
  `titulo_curso_impreso`) + `codigo_validacion`/`firma_integridad`
  opcionales — `unique(parent_curso_part)`: re-generar un diploma hace
  `update`, no duplica, y **conserva el mismo código de validación** entre
  re-emisiones (no tiene sentido invalidar el QR de un diploma ya impreso
  solo porque se corrigió el nombre).

**El PDF final nunca se guarda en ningún lado** — se genera al vuelo en
cada descarga (`src/lib/diplomas/obtener-diploma-pdf.ts` →
`generarDiplomaPdf()` en `src/lib/diplomas/generar-diploma.ts`), mismo
criterio que el QR de certificados (que tampoco se persiste como archivo).
Motor: `pdf-lib` + `@pdf-lib/fontkit` (puro JS, sin binarios nativos —
mismo criterio que evitó el bug de fuentes en Vercel serverless de la
sección 19) incrusta la fuente **EB Garamond** (OFL, descargada igual que
Roboto Mono) y centra cada texto dentro de su caja reduciendo el tamaño de
fuente si no cabe a lo ancho (`heightAtSize`/mitad de caja — aproximación
estándar, no pixel-perfecta pero suficiente para un diploma). La caja QR
reutiliza `generarQrConCodigoPng()`/`urlValidacion()` de `src/lib/qr.ts`
tal cual, sin modificarlas — confirmado genérico, no depende de la tabla
`certificados`.

**Picker visual de cajas** (`/admin/cursos/plantillas/[id]/picker`): usa
`pdfjs-dist` — **solo corre en el navegador del admin**, nunca en el
servidor, precisamente para no repetir el problema de fuentes/fontconfig
en serverless. Renderiza la plantilla en un `<canvas>`, el admin dibuja un
rectángulo por campo con clic+arrastre, y esas coordenadas de píxel se
convierten a puntos PDF con el factor de escala conocido
(`ancho_pt / canvasWidthPx`, invirtiendo el eje Y porque PDF crece hacia
arriba y el canvas hacia abajo). El worker de pdf.js
(`pdf.worker.min.mjs`) está copiado a mano en `public/pdfjs/` — **si se
actualiza la versión de `pdfjs-dist` en `package.json`, hay que volver a
copiar ese archivo** desde `node_modules/pdfjs-dist/build/`, si no el
picker deja de renderizar (no hay build step automático para esto).

**Validador (`/validar/[codigo]`)**: si el UUID no matchea ningún
`certificados`, prueba `diplomas` — son tablas independientes con UUIDs
propios, sin riesgo real de colisión. El bloque de resultado de un diploma
es más simple que el de un certificado (nombre, curso, fecha de emisión —
sin folio/vigencia/cronología, conceptos que no aplican). Firma de
integridad propia en `src/lib/exam/firma-diploma.ts`
(`calcularFirmaDiploma`/`verificarFirmaDiploma`), mismo patrón HMAC que
`firma-certificado.ts`, reutilizando la misma variable de entorno
`CERTIFICADO_FIRMA_SECRET` (el payload distinto ya separa el dominio de
las dos firmas).

**UI de administración**: `/admin/cursos` (listado), `/admin/cursos/nuevo`
y `/editar` (form con `<select>` de plantilla existente),
`/admin/cursos/[id]` (detalle: participantes + checkboxes + "Generar
diplomas" + descarga individual/ZIP), `/admin/cursos/[id]/importar`
(mismo parser de Excel que exámenes, adaptado a `curso_participantes`, sin
la parte de credenciales/email que no aplica aquí), `/admin/cursos/plantillas`
(biblioteca de plantillas reutilizables + su picker).

**Pendiente: video on-demand y transmisión en vivo (Zoom) — (2026-09-11)**

Visión a futuro, **no empezar sin que el usuario lo pida explícitamente**
— surgió de una pregunta sobre qué reproductor usar para subir cursos en
video y cómo se integraría una transmisión en vivo, dado que INACIEP ya
transmite en vivo por Zoom hoy.

*Video grabado (on-demand)*: no sirve un `<video>` con el archivo tal
cual — hace falta un proveedor que transcodifique a varias calidades
(HLS/DASH) y dé un reproductor adaptable. Mismas opciones ya evaluadas en
la sección 18 ("Pendiente: plataforma de cursos"): **Mux** (más simple de
integrar con Next.js, componente oficial `@mux/mux-player-react`, cobra
por minuto almacenado/reproducido), **Cloudflare Stream** (similar), o
**Bunny Stream** (más barato, menos pulido).

*Transmisión en vivo vía Zoom* — 3 niveles de integración posibles, de
menor a mayor esfuerzo:

1. **Solo un enlace** — el admin crea la reunión/webinar en Zoom como ya
   lo hace hoy y pega el link al curso; los participantes ven un botón
   "Unirse a la transmisión en vivo" a la hora programada. Sin API de
   Zoom, solo un campo más en `cursos` (o una tabla de "sesiones en
   vivo" si un curso puede tener varias fechas).
2. **Automatizar creación + asistencia por participante (recomendado
   como punto de partida)** — usando una app "Server-to-Server OAuth" de
   Zoom (gratis de configurar en el Marketplace), se puede: crear el
   Webinar/Meeting por API desde el admin; usar **Webinars con
   registro** para que cada participante reciba su propio link único
   ligado a su correo; y, después del evento, consultar por API quién
   asistió y cuánto tiempo (`GET /report/...participants`) — se
   correlaciona directo con `curso_participantes` por email, y abre la
   puerta a condicionar la emisión del diploma a asistencia mínima. La
   grabación en la nube de Zoom también se puede jalar por API después y
   subirla a Mux/Cloudflare Stream como versión on-demand del mismo
   evento.
3. **Zoom embebido dentro del sitio (Meeting SDK)** — la transmisión se
   ve sin salir a zoom.us. Más pesado: requiere una app aprobada en el
   Marketplace de Zoom, firma de credenciales del lado del servidor, y
   un bundle de JS considerable. Solo vale la pena si "no salir del
   sitio" es un requisito de marca no negociable.

## 4. Pendientes generales del proyecto (de `CONTEXT.md` sección 6, aún abiertos)

1. ~~Aplicar la migración `0001_init.sql` en Supabase~~ **Hecho (2026-08-04)**, ver
   sección 1, punto 5 y sección 2 de este archivo.
2. ~~Revisar la función `public.rls_auto_enable()`~~ **Hecho (2026-08-06)** — ver
   sección 14.
3. ~~Workflow de GitHub Actions para evitar que Supabase Free pause el
   proyecto tras 7 días de inactividad~~ **Hecho (2026-08-06), corregido
   (2026-09-13)** — `.github/workflows/keep-supabase-alive.yml`. Nota: al
   revisarlo un mes después se encontró que nunca había disparado por cron
   (solo la prueba manual inicial) — GitHub Actions descarta ejecuciones
   programadas en repos con poca actividad en vez de encolarlas (límite de
   la plataforma). El proyecto no se pausó solo porque el uso real del
   sitio lo mantuvo activo por su cuenta. Se cambió de lunes/jueves a
   diario para subir las probabilidades de que dispare dentro de la
   ventana de 7 días — sigue sin ser 100% garantizado; si algún día
   aparece pausado, se reactiva a mano en el dashboard de Supabase.
4. ~~Elegir proveedor de email transaccional~~ **Decidido (2026-08-05): SMTP propio de
   INACIEP.** Código construido, envío real bloqueado por un incidente de seguridad
   ajeno al proyecto (cuenta de correo `jrubio@inaciep.mx` comprometida) — ver sección 8.
5. ~~Arrancar el proyecto Next.js~~ **Hecho (2026-08-04)** — ver sección 5 de este
   archivo.
6. ~~Conectar el repo a Vercel~~ **Hecho (2026-08-07)** — ver sección 17.
   Producción: `https://examenes-giao.vercel.app`.
7. ~~Construir el flujo público del examen~~ **Hecho (2026-08-05)** — ver sección 9.
8. ~~Calificación manual de `texto_libre` y emisión de certificados/folio~~ **Hecho
   (2026-08-05)** — ver sección 10 (módulo de Resultados).
9. ~~Exportar respuestas/resultados a Excel~~ **Hecho (2026-08-05)** — ver sección 11.
10. ~~Vista agrupada por participante con acordeón de todos sus intentos~~ **Hecho
    (2026-08-07)** — ver sección 17 (`ResultadosAgrupados`).
11. **Nuevo (2026-08-07):** sistema multi-tenant a futuro, inspirado en
    easy-lms.com — ver sección 17, "Pendiente: sistema multi-tenant". Solo
    visión a largo plazo, no empezar sin que el usuario lo pida.
12. ~~Módulo de encuestas (link público, respuestas anónimas, 5 tipos de
    pregunta)~~ **Hecho (2026-08-13)** — ver sección 18.
13. **Nuevo (2026-08-13):** plataforma de cursos (diapositivas/video) a
    futuro — ver sección 18, "Pendiente: plataforma de cursos". Solo visión
    a largo plazo, no empezar sin que el usuario lo pida.
14. ~~Validador público de certificados con QR, código OTP para búsqueda por
    correo, y firma de integridad (Nivel 1)~~ **Hecho (2026-08-22)** — ver
    sección 19.
15. **Nuevo (2026-08-22):** firma digital real / PKI (Nivel 2) a futuro —
    ver sección 19, "Pendiente: firma digital real / PKI". Decisión
    institucional/legal tanto como técnica, no empezar sin que el usuario
    lo pida.
16. ~~Módulo Cursos con diplomas PDF automáticos — flujo manual~~ **Hecho
    (2026-09-07)** — ver sección 20.
17. **Nuevo (2026-09-07):** integración Cursos ↔ Exámenes — diploma
    automático al aprobar un examen ligado a un curso. Requiere volver
    opcional `examenes.parent_cert` y tocar el flujo de aprobación de
    certificados ya en producción — ver sección 20, "Explícitamente fuera
    de esta entrega". No empezar sin que el usuario lo pida.
18. **Nuevo (2026-09-11):** video on-demand (Mux/Cloudflare Stream/Bunny)
    y transmisión en vivo vía Zoom (3 niveles: solo enlace, API con
    registro + asistencia, o Meeting SDK embebido) — ver sección 20,
    "Pendiente: video on-demand y transmisión en vivo (Zoom)". Visión a
    futuro, no empezar sin que el usuario lo pida.
