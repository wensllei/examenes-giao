# Sistema de Exámenes — Contexto del Proyecto

## Origen
Este proyecto nace como una extracción/réplica del **módulo de exámenes** del sistema
**GIAO v8** (PHP 8.2 + MySQL, en `/Applications/XAMPP/xamppfiles/htdocs/GIAO-v8`), con el
objetivo de sacarlo a un ecosistema serverless/gestionado (Next.js/React + Supabase),
independiente del servidor PHP actual.

Este documento describe el **funcionamiento completo y real** del sistema original en PHP
(extraído directamente del código fuente), para poder replicarlo sin perder funcionalidad.

## ⚠️ Independencia total de GIAO (decisión firme)
El nuevo sistema **NO debe relacionarse con la tabla `user_cli` de GIAO ni con ninguna
otra tabla del sistema original** (`reg_pub`, `publicacion`, `certificaciones`,
`detalle_user_titulacion`, etc.). Es un **sistema independiente**, con su propia base de
datos (Supabase) y su propio modelo de participantes.

- No hay FK, join, ni consulta cruzada hacia la base de datos de GIAO.
- La carga de participantes es manual (ver Fase 1) — se ingresan directamente en el nuevo
  sistema, no se sincronizan ni se validan contra `user_cli`/`reg_pub`.
- Todo lo documentado en las secciones 1-4 de este archivo es **referencia de
  comportamiento/lógica** a replicar (flujo de examen, tipos de pregunta, cronómetro,
  emails, etc.), **no un esquema de datos a compartir** con GIAO.
- Si en el futuro se requiere alguna relación con GIAO (ej. validar que alguien pagó un
  curso), debe ser explícitamente decidido — no asumir integración por defecto.
- **Refuerzo (2026-08-04):** al usuario le comentaron que **el proyecto/grupo GIAO va a
  desaparecer**. Esto hace aún más firme la decisión de independencia total — no tendría
  sentido construir ninguna integración (ni siquiera un puente opcional) hacia un sistema
  que va a dejar de existir. Se descartó por esto un puente de sincronización de
  certificados que se había considerado brevemente el mismo día (ver sección 6, punto 2).

## Fase 1 del proyecto nuevo (alcance reducido, decidido en conversación)
- Por ahora, **sin pasarela de pago integrada**: el cobro a los participantes se gestiona
  manualmente fuera del sistema (ya se hizo para las 16 personas actuales).
- Flujo fase 1: **cargar usuarios ya pagados → generar credenciales → enviar email
  personalizado con usuario y contraseña → el usuario presenta el examen → se
  extraen/revisan sus respuestas**.
- Todo lo relacionado con Stripe, preventas y cobros del sistema original se documenta
  aquí como **referencia completa**, para poder incorporarse después si se retoma el cobro
  dentro de la propia app.

---

## 1. Flujo del participante (público, `/examen/` en el sistema PHP)

### 1.1 Login (`login.php`)
- URL con parámetro `?exam=<id_exam>`. Si no se especifica examen, muestra una lista de
  exámenes activos disponibles (`activo = 1`) para elegir.
- Formulario simple: **correo electrónico + contraseña** (ambos entregados por email).
- Valida contra `exam_sesiones` (`email_cli` + `password_exam`, comparación case-insensitive
  en el email) — **no hay tabla de usuarios propia**, la sesión de examen ES la identidad.
- Si las credenciales son correctas, guarda `exam_sesion_id` en la sesión PHP (`$_SESSION`)
  y redirige según el estado:
  - `completado = 1` → pantalla final (`fin.php`)
  - `iniciado_en` ya tiene valor → continúa el examen (`pregunta.php`)
  - si no → pantalla de instrucciones (`instrucciones.php`)
- Un mismo email puede tener varias sesiones (varios intentos) — el login siempre
  encuentra la fila específica por email+password de esa sesión.

### 1.2 Instrucciones / comenzar (`instrucciones.php`)
- Verifica ventana de tiempo del examen: `antes` (aún no abre) / `activo` / `despues`
  (ya cerró) — comparando `NOW()` contra `fecha_inicio`/`fecha_fin` del examen.
- Muestra: número de preguntas, tiempo total en minutos, puntaje mínimo para aprobar,
  mensaje de instrucciones configurable (`msg_inicio`).
- Al hacer clic en "Comenzar examen" (solo si estado = `activo`):
  - Selecciona **preguntas aleatorias** del banco asignado al examen
    (`ORDER BY RAND()`), tantas como indique `num_preguntas` (o todas las disponibles si
    hay menos).
  - Guarda el array de IDs de preguntas en `preguntas_json` de la sesión.
  - Marca `iniciado_en = NOW()` — **este es el instante que dispara el cronómetro**.
- Si el banco tiene menos preguntas que las configuradas, avisa y usa todas las
  disponibles.

### 1.3 Presentar el examen (`pregunta.php`) — el corazón del sistema
- Carga la sesión y calcula tiempo restante en **cada request** con
  `TIMESTAMPDIFF(SECOND, iniciado_en, NOW())` en el propio SQL (no se confía en el reloj
  del cliente para la lógica de servidor — el timer visual en JS es solo UI).
- **Navegación por preguntas**: barra superior con números de pregunta clicables,
  coloreados (verde = respondida, rojo/marcado = actual, gris = vacía). El participante
  puede saltar entre preguntas libremente, en cualquier orden.
- **Guardado individual**: cada pregunta se guarda con su propio POST
  (`INSERT ... ON DUPLICATE KEY UPDATE` en `exam_respuestas`), no hay un solo submit al
  final. Tras guardar, salta automáticamente a la siguiente pregunta sin responder.
- **Tipos de pregunta** (tabla `banco_items.tipo`):
  - `multiple` — opción A/B/C/D (hasta 4 opciones, algunas pueden faltar)
  - `verdadero_falso` — Verdadero/Falso
  - `texto_libre` — respuesta abierta, **requiere calificación manual** del admin después
- **Corrección automática**: para `multiple` y `verdadero_falso`, se compara la respuesta
  contra `banco_items.respuesta_correcta` (case-insensitive) al momento de guardar y se
  graba `es_correcta` (1/0). Para `texto_libre`, `es_correcta` queda `NULL` hasta que el
  admin la califique manualmente.
- **Tiempo agotado**: si en cualquier guardado el tiempo transcurrido ya superó
  `tiempo_total_min * 60`, redirige automáticamente a `fin.php`, **cerrando el examen con
  lo que se alcanzó a responder**. El JS del cliente también hace auto-submit al llegar a
  0 (con animación de alerta en el último minuto), pero el servidor es la autoridad real.
- Advertencias explícitas al usuario: no cerrar/recargar el navegador, el examen no se
  puede pausar una vez iniciado.

### 1.4 Finalizar (`fin.php`)
- Si la sesión aún no está `completado`, calcula el **puntaje automático**:
  `puntaje = correctas / calificadas * 100` — importante: **solo cuenta las respuestas ya
  calificadas** (`es_correcta IS NOT NULL`). Si hay preguntas de texto libre sin calificar
  aún, no cuentan ni a favor ni en contra hasta que el admin las revise; el puntaje se
  recalcula cada vez que el admin califica una respuesta abierta.
  - `aprobado = 1` si `puntaje >= puntaje_min` del examen, si no `0`.
  - Marca `completado = 1`, `terminado_en = NOW()`.
- **El participante NUNCA ve su puntaje ni si aprobó** — solo un mensaje de confirmación
  genérico ("tus respuestas han sido registradas, el equipo revisará tu evaluación, los
  resultados se comunican por correo"). Puede mostrarse un mensaje final personalizado
  (`msg_fin` del examen).

---

## 2. Panel de administración

### 2.1 Configuración del examen (`admin/exam_form.php` para crear, `admin/exam_hub.php` tab
`config` para editar)
Campos configurables por examen:
- **General**: título, certificación asociada (obligatoria), evento/curso vinculado
  (opcional — sirve para validar participantes tipo "R"), activo/inactivo (visibilidad
  pública).
- **Ventana de disponibilidad**: fecha/hora inicio y fin.
- **Parámetros**: preguntas por participante (elegidas al azar del banco), tiempo total en
  minutos, puntaje mínimo para aprobar (%), intentos máximos permitidos.
- **Precios dinámicos** (fase futura — no aplica en fase 1 del proyecto nuevo): precio
  normal + hasta 2 niveles de preventa con precio y fecha límite cada uno. Lógica de
  vigencia: `hoy < preventa2_hasta` → preventa2 (descuento máximo); si no,
  `hoy < preventa1_hasta` → preventa1; si no → precio normal.
- **Modo prueba** (`admin/exam_test_mode.php`): toggle por examen que genera un
  `token_prueba` único (32 bytes aleatorios en hex). URL privada de prueba:
  `/evaluaciones/?exam=<id>&token_prueba=<token>` — el examen no aparece en el listado
  público mientras `modo_prueba = 1`. Se puede regenerar el token (invalida la URL
  anterior) y "limpiar" de un clic todos los registros/sesiones marcados
  `reg_mode = 'test'` sin afectar datos de producción. Incluye recordatorio de la tarjeta
  de prueba de Stripe (4242 4242 4242 4242).
- **Mensajes**: descripción de la certificación (pública), mensaje de instrucciones
  (antes de iniciar), mensaje final (al terminar).

### 2.2 Banco de preguntas (`admin/exam_hub.php` tab `banco`, `admin/banco_form.php`)
- Los bancos de preguntas (`bancos_preguntas`) pertenecen a una **certificación**, no a un
  examen específico — un banco se puede reutilizar entre varios exámenes de la misma
  certificación.
- Cada pregunta (`banco_items`) tiene tipo (multiple/verdadero_falso/texto_libre),
  enunciado, hasta 4 opciones y la respuesta correcta (no aplica para texto_libre).
- **Asignación al examen** (`admin/exam_asignar.php`): selección manual de qué preguntas
  del banco (o bancos) de la certificación entran al "pool" del examen (tabla
  `exam_items`, relación N:M examen↔pregunta). De ese pool, el sistema sortea
  aleatoriamente `num_preguntas` para cada participante al iniciar.

### 2.3 Participantes (`admin/exam_hub.php` tab `participantes`)
- Dashboard con contadores: inscritos, pagados, pendientes, cortesías, y resumen
  financiero (subtotal, IVA 16%, comisión Stripe estimada ~2.9%+$0.30, neto).
- **Alta manual**: nombre, correo, tipo (`R` = Regular/viene de un evento, `S` =
  Suficiencia/examen directo sin curso previo), monto, forma de pago
  (stripe/transferencia/cortesía). Las cortesías generan credenciales **automáticamente**
  al registrarse.
- **Sincronizar desde evento**: si el examen está vinculado a un curso (`parent_pub`),
  importa en un clic a todos los participantes que ya pagaron ese curso en `reg_pub` (que
  no estén ya importados), creando su registro de examen y su sesión/credenciales
  automáticamente.
- **Gestión de estado de pago**: confirmar pago por transferencia (dispara envío de
  credenciales), marcar cortesía, revertir a pendiente. Los pagos vía Stripe se confirman
  solos por webhook (el admin ve "Esperando webhook" mientras tanto).
- Eliminar un registro solo es posible si **aún no tiene sesión de examen** creada (evita
  perder el historial de alguien que ya presentó).

### 2.4 Generación de credenciales (dispara en varios puntos)
Función común `crearSesionSiNecesario()` / `generarCredencialExamenSiAplica()`:
1. Verifica que no exista ya una sesión sin iniciar para ese email en ese examen (evita
   duplicados).
2. Genera una **contraseña aleatoria de 10 caracteres** desde un alfabeto sin caracteres
   ambiguos (`ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789` — sin `I`, `O`, `l`,
   `0`, `1`).
3. Inserta la fila en `exam_sesiones` (email + password, sin iniciar aún).
4. Envía el email de credenciales vía PHPMailer (SMTP propio del dominio) y marca
   `email_enviado = 1` si tuvo éxito.

Se dispara en: confirmación de pago por transferencia, importación desde evento, alta
manual como cortesía, y al conceder manualmente un "nuevo intento" desde resultados.

### 2.5 Resultados (`admin/exam_hub.php` tab `resultados`)
- Agrupa **por participante** (email), mostrando todos sus intentos/sesiones en un
  acordeón expandible. Métricas: total participantes, completados, aprobados.
- Por cada intento: contraseña usada, estado (sin iniciar/en progreso/completado),
  puntaje, y el detalle de cada respuesta con la pregunta, lo que respondió, la respuesta
  correcta (si aplica) y si fue correcta.
- **Calificación manual de texto libre**: botones ✓/✗ por respuesta abierta pendiente, o
  "marcar todas correctas" para agilizar. Recalcula el puntaje automáticamente al
  calificar.
- **Aprobar y certificar**: selección múltiple (checkbox por participante, usa su
  intento con mejor puntaje) → botón masivo "Marcar aprobados y generar certificados".
  Al aprobar, inserta un registro en `detalle_user_titulacion` (tabla de certificados ya
  existente en GIAO) con: prefijo de la certificación, número de certificado
  autoincremental (basado en el máximo existente o `serie_inicial` de la certificación),
  vigencia de 2 años desde la fecha de emisión. Evita duplicar certificado si el
  participante ya tiene uno para esa certificación.
- **Nuevo intento**: modal para conceder un intento adicional a un participante — crea
  una nueva sesión con password distinta y reenvía credenciales por email.
- **Exportar a Excel** (PhpSpreadsheet): nombre, email, tipo, puntaje, aprobado, fecha
  inicio/fin, para todos los participantes del examen.

---

## 3. Modelo de datos (esquema real, MySQL)

```sql
certificaciones (
  id_cert, nombre, prefijo UNIQUE, sede DEFAULT 'MX',
  serie_inicial, descripcion, activo, created_at
)

bancos_preguntas (
  id_banco, parent_cert -> certificaciones, nombre, descripcion, activo, created_at
)

banco_items (
  id_item, parent_banco -> bancos_preguntas,
  tipo ENUM('multiple','verdadero_falso','texto_libre'),
  pregunta, opcion_a, opcion_b, opcion_c, opcion_d,
  respuesta_correcta, activo
)

examenes (
  id_exam, parent_cert -> certificaciones, parent_pub -> publicacion (nullable),
  titulo, fecha_inicio, fecha_fin,
  num_preguntas DEFAULT 10, tiempo_total_min DEFAULT 60,
  puntaje_min DEFAULT 70, intentos_max DEFAULT 1,
  precio_centavos DEFAULT 0,
  preventa1_precio_centavos, preventa1_hasta,
  preventa2_precio_centavos, preventa2_hasta,
  msg_inicio, msg_fin, cert_descripcion,
  activo DEFAULT 1,
  modo_prueba DEFAULT 0, token_prueba UNIQUE,
  created_at
)

exam_items (              -- pool de preguntas asignadas a un examen (N:M)
  id_exam_item, parent_exam -> examenes, parent_item -> banco_items
)

exam_registros (           -- inscripción/pago de un participante a un examen
  id_reg_exam, referencia UNIQUE, parent_exam -> examenes,
  nombre, email, tipo_estudiante CHAR(1) DEFAULT 'S',  -- 'R' regular (curso) | 'S' suficiencia
  monto DECIMAL(10,2), tipo_pago ENUM('stripe','transferencia','cortesia'),
  stripe_session_id, stripe_fee_centavos,
  stat_pag ENUM('pendiente','pagado','cortesia','fallido'),
  fecha_pago, notas,
  reg_mode ENUM('test','production') DEFAULT 'production',
  created_at
)

exam_sesiones (             -- una fila por INTENTO de examen (identidad de acceso)
  id_sesion, parent_exam -> examenes, parent_reg -> exam_registros (nullable),
  email_cli, tipo_estudiante CHAR(1) DEFAULT 'R',
  password_exam CHAR(10),
  preguntas_json,           -- array de IDs de banco_items sorteados para esta sesión
  pregunta_actual DEFAULT 0,
  iniciado_en, terminado_en,
  completado DEFAULT 0,
  puntaje DECIMAL(5,2), aprobado TINYINT NULL,
  email_enviado DEFAULT 0
)

exam_respuestas (
  id_respuesta, parent_sesion -> exam_sesiones, parent_pregunta -> banco_items,
  respuesta TEXT, es_correcta TINYINT NULL   -- NULL = pendiente de calificar (texto libre)
)

-- Tabla preexistente de GIAO, reutilizada para emitir certificados:
detalle_user_titulacion (
  id_titulo, prefijo, parent_cert, tipo_estudiante, anio_certificacion,
  sede_programa, serie_tit, numero_en_cert, tipo, email, datos_cli,
  fecha_entrega, fecha_vigencia, condicion, cronologia
)
```

**Relación clave para replicar en el nuevo sistema:** `exam_registros` (quién pagó/está
inscrito, con estado de pago) es distinta de `exam_sesiones` (cada intento real de
examen, con su propia contraseña, cronómetro y respuestas). Un registro puede no tener
sesión aún (no se le han generado credenciales); una sesión puede no tener registro
asociado (`parent_reg` nullable — pasa con "nuevo intento" manual, que crea sesión
directa sin registro de pago nuevo).

---

## 4. Emails (referencia de contenido — `resources/exam_mailer.php`, vía PHPMailer/SMTP)
Tres variantes, todas HTML con diseño de marca GIAO (rojo `#9C1B1F`, tarjeta blanca,
tabla-based para compatibilidad de clientes de correo), con copia oculta (BCC) a
`contacto@giaoanticorrupcion.mx`:

1. **`enviarCredencialesExamen()`** — pago confirmado (o cortesía), acceso inmediato.
   Incluye: título del examen, curso asociado, ventana de disponibilidad, usuario
   (=email), contraseña destacada visualmente, botón "Ir a la evaluación" con URL directa
   (`/examen/login.php?exam=<id>`).
2. **`enviarPendienteTransferencia()`** — transferencia registrada, aún sin confirmar.
   Sin credenciales todavía; avisa que se verificará en 24h hábiles.
3. **`enviarConfirmacionTransferencia()`** — transferencia ya confirmada por el admin.
   Mismo contenido que el #1 pero con encabezado distinto ("Pago confirmado").

**Para el proyecto nuevo (fase 1, sin pagos):** solo se necesita el equivalente del email
#1 — se dispara al cargar manualmente a un usuario ya pagado, no hay flujo de "pendiente".

---

## 5. Decisiones de infraestructura (proyecto nuevo)

### Frontend/Backend
- **React / Next.js**, desplegado en **Vercel**.
- El plan **Hobby (gratis) de Vercel es solo para uso no comercial**. Si el sistema
  vuelve a cobrar dentro de la app, se requiere **Pro ($20/usuario/mes)**.

### Base de datos / Backend-as-a-Service
- **Supabase**, plan **Free** (decisión actual, por costo y bajo volumen: 16 usuarios).
- Free incluye: 500 MB DB, 50k MAUs, requests ilimitados, 2 proyectos.
- **Riesgo conocido:** proyectos Free se pausan tras **7 días de inactividad**.
  - Supabase avisa por email antes de pausar, y de nuevo al pausar.
  - Restauración es **manual desde el dashboard**, toma minutos, datos intactos.
  - Tras **90 días pausado sin restaurar**, se pierde el restore de un clic y eventualmente
    se borra.
  - **Mitigación planeada:** workflow de **GitHub Actions** programado (gratis) con un
    query trivial a la DB ~2 veces por semana para evitar la pausa. **Pendiente de
    implementar.**
- **Alternativa evaluada y descartada por ahora:** Railway ($5/mes) — hostear DB + app en
  un solo lugar, sin pausa forzada por inactividad (el "sleep" ahí es opcional). Permite
  múltiples proyectos en la misma cuenta compartiendo el crédito de $5. Retomar si la
  pausa de Supabase se vuelve un problema recurrente en la práctica.

### Envío de emails
- Aún no integrado. Candidatos: **Resend** o **Postmark** (ambos con free tier suficiente
  para 16 usuarios — Resend: 100 emails/día gratis).
- Se dispararía desde una Supabase Edge Function o una función serverless de
  Next.js/Vercel al cargar/activar a un usuario.

---

## 6. Preguntas abiertas / pendientes para el proyecto nuevo
1. ~~¿Se replica el modelo completo (bancos de preguntas, selección aleatoria, tipos de
   pregunta múltiple/V-F/texto libre, certificaciones) o solo un subconjunto para
   arrancar?~~ **Decidido (2026-08-04): modelo completo**, igual que GIAO v8.
2. ~~¿Se necesita el concepto de "certificación" con emisión de folio/certificado, o por
   ahora basta con aprobado/no aprobado?~~ **Decidido (2026-08-04): sí, con folio propio**
   (tabla `certificados`, numeración por certificación).
   - ~~⚠️ Excepción a la independencia total de GIAO: puente de sincronización hacia
     `detalle_user_titulacion`~~ — **decisión revertida el mismo día (2026-08-04).**
     Se había acordado un puente hacia GIAO, pero surgió información nueva: **el proyecto
     GIAO va a desaparecer** (comentado por terceros al usuario). Ya no tiene sentido
     construir ni mantener una sincronización hacia un sistema que dejará de existir. Se
     eliminaron las columnas `sync_giao_status`/`sync_giao_at`/`sync_giao_error` de la
     tabla `certificados` en `supabase/migrations/0001_init.sql`. **Vuelve a aplicar
     íntegramente la sección "Independencia total de GIAO" al inicio de este documento,
     sin excepciones.**
3. Implementar el workflow de GitHub Actions para evitar la pausa de Supabase.
4. Elegir proveedor de email transaccional (Resend vs Postmark) e implementar el envío de
   credenciales.
5. ~~¿El sistema queda aislado o consulta datos de GIAO?~~ **Decidido: totalmente
   aislado, sin relación con `user_cli` ni ninguna otra tabla de GIAO, sin excepciones**
   (la excepción de certificados del punto 2 quedó revertida el mismo día). Refuerza esto
   el hecho de que **el proyecto/grupo GIAO va a desaparecer** — no habría ni sistema del
   otro lado con el que sincronizar. Ver sección "Independencia total de GIAO" al inicio
   de este documento.
6. ~~Diseñar el esquema mínimo de datos para fase 1~~ **Hecho (2026-08-04):** ver
   `supabase/migrations/0001_init.sql` — 9 tablas (`certificaciones`,
   `bancos_preguntas`, `banco_items`, `examenes`, `exam_items`, `participantes`,
   `exam_sesiones`, `exam_respuestas`, `certificados`), adaptadas a Postgres/Supabase
   con `participantes` separado de `exam_sesiones` (igual que `exam_registros` vs
   `exam_sesiones` en GIAO), sin columnas de pago/Stripe/preventas (fase 1 sin pasarela),
   y RLS activado en todas las tablas (bloqueo por defecto; el backend usa la
   `service_role` key).
7. ~~Pendiente: definir e implementar el endpoint del lado GIAO para el puente de
   certificados del punto 2.~~ **Sin efecto (2026-08-04)** — el puente quedó revertido,
   ver punto 2. No hay trabajo pendiente del lado GIAO.

## 7. Posible evolución futura (visión, no en alcance actual)
Se discutió la posibilidad de convertir el sistema en un **producto multi-tenant**, donde
distintos organizadores paguen una suscripción para administrar exámenes a sus propias
comunidades (Supabase RLS para aislar datos por tenant + Stripe Billing para
suscripciones). Esto implicaría rediseñar el modelo de datos alrededor de
organización → plan → examen → participantes, y sí requeriría los planes pagos de
Supabase y Vercel desde el inicio (uso comercial). **No se ha decidido avanzar en esta
dirección todavía.**
