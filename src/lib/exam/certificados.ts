import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/supabase/database.types";
import { calcularFirmaCertificado } from "./firma-certificado";

export type CertificadoConEventos = {
  certificado: Tables<"certificados">;
  eventos: Tables<"certificado_eventos">[];
};

/**
 * Emite (primera vez) o recertifica (si el participante ya tiene folio en
 * esta certificación) el certificado de una sesión aprobada.
 *
 * - `certificados` es el folio maestro: UNO por participante+certificación,
 *   `numero_serie` no cambia nunca una vez asignado.
 * - `certificado_eventos` es la cronología: una fila por cada emisión o
 *   recertificación. El año y el sufijo "-R{año}" del folio salen del
 *   evento MÁS RECIENTE, no de la tabla maestra.
 *
 * Idempotente: si ya existe un evento para esta misma sesión (ej. se llamó
 * dos veces por auto-notificación + aprobación manual), no duplica nada.
 */
export async function emitirCertificado(
  supabase: SupabaseClient<Database>,
  params: { idSesion: number; idCert: number }
): Promise<CertificadoConEventos | null> {
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select(
      "parent_part, tipo_estudiante, email_cli, participantes(nombre), examenes(cert_fecha_emision, cert_fecha_vigencia)"
    )
    .eq("id_sesion", params.idSesion)
    .single();

  if (!sesion?.parent_part || !sesion.participantes) {
    console.error("[emitirCertificado] la sesión no tiene participante asociado");
    return null;
  }

  const { data: certificacion } = await supabase
    .from("certificaciones")
    .select("prefijo, serie_inicial, sede")
    .eq("id_cert", params.idCert)
    .single();

  if (!certificacion) return null;

  let { data: existente } = await supabase
    .from("certificados")
    .select("*")
    .eq("parent_cert", params.idCert)
    .eq("parent_participante", sesion.parent_part)
    .maybeSingle();

  // Sin coincidencia por ID: puede ser un folio histórico (importado sin
  // parent_participante) de la MISMA persona, que ahora se registró de
  // nuevo con un id_participante distinto. Se busca por correo y, si
  // aparece, se auto-liga — así la próxima vez ya coincide directo por ID
  // y nadie tiene que ligarlo a mano.
  if (!existente) {
    const { data: porCorreo } = await supabase
      .from("certificados")
      .select("*")
      .eq("parent_cert", params.idCert)
      .is("parent_participante", null)
      .ilike("email", sesion.email_cli)
      .maybeSingle();

    if (porCorreo) {
      const { data: ligado } = await supabase
        .from("certificados")
        .update({ parent_participante: sesion.parent_part })
        .eq("id_certificado", porCorreo.id_certificado)
        .select("*")
        .single();
      existente = ligado ?? porCorreo;
    }
  }

  // El examen puede fijar fecha de emisión/vencimiento propias (impresión
  // física en lote) — si no las fija, se usa el momento de la aprobación
  // +2 años, como antes.
  const ahora = new Date();
  const fechaEmision = sesion.examenes?.cert_fecha_emision
    ? new Date(sesion.examenes.cert_fecha_emision)
    : ahora;
  const anio = fechaEmision.getFullYear();
  const fechaVigencia = sesion.examenes?.cert_fecha_vigencia
    ? new Date(sesion.examenes.cert_fecha_vigencia)
    : new Date(fechaEmision.getFullYear() + 2, fechaEmision.getMonth(), fechaEmision.getDate());

  let certificado = existente;

  if (!certificado) {
    // Primera emisión: numero_serie correlativo por certificación.
    const { data: ultimo } = await supabase
      .from("certificados")
      .select("numero_serie")
      .eq("parent_cert", params.idCert)
      .order("numero_serie", { ascending: false })
      .limit(1)
      .maybeSingle();

    const numeroSerie = ultimo ? ultimo.numero_serie + 1 : certificacion.serie_inicial;

    const { data: nuevo, error } = await supabase
      .from("certificados")
      .insert({
        parent_cert: params.idCert,
        parent_participante: sesion.parent_part,
        prefijo: certificacion.prefijo,
        numero_serie: numeroSerie,
        tipo_estudiante: sesion.tipo_estudiante,
        sede: certificacion.sede,
        nombre: sesion.participantes.nombre,
        email: sesion.email_cli,
      })
      .select("*")
      .single();

    if (error || !nuevo) {
      console.error("[emitirCertificado] insert certificados", error);
      return null;
    }
    certificado = nuevo;

    // La firma incluye id_certificado, que solo se conoce después del
    // insert — se calcula y guarda en un segundo paso.
    const firma = calcularFirmaCertificado(certificado);
    await supabase
      .from("certificados")
      .update({ firma_integridad: firma })
      .eq("id_certificado", certificado.id_certificado);
    certificado.firma_integridad = firma;
  } else {
    // Ya tenía folio: refresca datos por si cambiaron desde la última vez,
    // y recalcula la firma (cambió nombre/correo/etc.).
    const datosActualizados = {
      tipo_estudiante: sesion.tipo_estudiante,
      sede: certificacion.sede,
      nombre: sesion.participantes.nombre,
      email: sesion.email_cli,
    };
    const firma = calcularFirmaCertificado({ ...certificado, ...datosActualizados });
    await supabase
      .from("certificados")
      .update({ ...datosActualizados, firma_integridad: firma })
      .eq("id_certificado", certificado.id_certificado);
    certificado = { ...certificado, ...datosActualizados, firma_integridad: firma };
  }

  const { data: eventoExistente } = await supabase
    .from("certificado_eventos")
    .select("*")
    .eq("parent_certificado", certificado.id_certificado)
    .eq("parent_sesion", params.idSesion)
    .maybeSingle();

  if (!eventoExistente) {
    const { count: totalEventosPrevios } = await supabase
      .from("certificado_eventos")
      .select("id_evento", { count: "exact", head: true })
      .eq("parent_certificado", certificado.id_certificado);

    const { error: errorEvento } = await supabase.from("certificado_eventos").insert({
      parent_certificado: certificado.id_certificado,
      parent_sesion: params.idSesion,
      tipo_evento: totalEventosPrevios && totalEventosPrevios > 0 ? "recertificacion" : "certificacion",
      anio,
      fecha_emision: fechaEmision.toISOString(),
      fecha_vigencia: fechaVigencia.toISOString(),
    });

    if (errorEvento) {
      console.error("[emitirCertificado] insert certificado_eventos", errorEvento);
    }
  }

  const { data: eventos } = await supabase
    .from("certificado_eventos")
    .select("*")
    .eq("parent_certificado", certificado.id_certificado)
    .order("fecha_emision", { ascending: true });

  return { certificado, eventos: eventos ?? [] };
}

export async function obtenerCertificadoDeSesion(
  supabase: SupabaseClient<Database>,
  idSesion: number
): Promise<CertificadoConEventos | null> {
  const { data: evento } = await supabase
    .from("certificado_eventos")
    .select("parent_certificado")
    .eq("parent_sesion", idSesion)
    .limit(1)
    .maybeSingle();

  if (!evento) return null;

  const { data: certificado } = await supabase
    .from("certificados")
    .select("*")
    .eq("id_certificado", evento.parent_certificado)
    .single();

  if (!certificado) return null;

  const { data: eventos } = await supabase
    .from("certificado_eventos")
    .select("*")
    .eq("parent_certificado", certificado.id_certificado)
    .order("fecha_emision", { ascending: true });

  return { certificado, eventos: eventos ?? [] };
}

/** Formato: prefijo/tipo_estudiante-año/numero_serieSede, +"-R{año}" si ya se recertificó. */
export function folioCertificado({ certificado, eventos }: CertificadoConEventos): string {
  const ultimo = eventos[eventos.length - 1];
  const anio = ultimo?.anio ?? new Date().getFullYear();
  const numero = String(certificado.numero_serie).padStart(3, "0");
  const base = `${certificado.prefijo}/${certificado.tipo_estudiante}-${anio}/${numero}${certificado.sede}`;
  return eventos.length > 1 ? `${base}-R${anio}` : base;
}

/** Vigencia del evento más reciente (emisión original o última recertificación). */
export function fechaVigenciaActual({ eventos }: CertificadoConEventos): string | null {
  return eventos[eventos.length - 1]?.fecha_vigencia ?? null;
}

/** Fecha de emisión del evento más reciente (emisión original o última recertificación). */
export function fechaEmisionActual({ eventos }: CertificadoConEventos): string | null {
  return eventos[eventos.length - 1]?.fecha_emision ?? null;
}

/** "C2021, R2023, R2026" — historial legible para mostrar en el admin. */
export function cronologiaTexto({ eventos }: CertificadoConEventos): string {
  return eventos
    .map((e) => `${e.tipo_evento === "certificacion" ? "C" : "R"}${e.anio}`)
    .join(", ");
}

export type FilaCertificado = {
  id_certificado: number;
  nombre: string;
  email: string;
  prefijo: string;
  numero_serie: number;
  tipo_estudiante: string;
  sede: string;
  condicion: boolean;
  created_at: string;
  parent_cert_nombre: string;
  parent_participante: { id: number; nombre: string } | null;
  folio: string;
  emision: string | null;
  vigencia: string | null;
  cronologia: string | null;
};

/**
 * Trae y da forma a las filas para las tablas de certificados del admin
 * (listado global en /admin/certificados y el listado por certificación en
 * /admin/certificaciones/[id]/certificados) — misma consulta, un solo lugar.
 */
export async function obtenerFilasCertificados(
  supabase: SupabaseClient<Database>,
  opts: { idCert?: number; ids?: number[] } = {}
): Promise<FilaCertificado[]> {
  let query = supabase
    .from("certificados")
    .select(
      "*, certificaciones(nombre, prefijo), participantes(id_participante, nombre, email), certificado_eventos(*)"
    )
    .order("prefijo", { ascending: true })
    .order("numero_serie", { ascending: true })
    .order("fecha_emision", { ascending: true, foreignTable: "certificado_eventos" });

  if (opts.idCert) {
    query = query.eq("parent_cert", opts.idCert);
  }
  if (opts.ids && opts.ids.length > 0) {
    query = query.in("id_certificado", opts.ids);
  }

  const { data } = await query;

  return (data ?? []).map((c) => {
    const conEventos: CertificadoConEventos = {
      certificado: c,
      eventos: c.certificado_eventos ?? [],
    };

    return {
      id_certificado: c.id_certificado,
      nombre: c.nombre,
      email: c.email,
      prefijo: c.prefijo,
      numero_serie: c.numero_serie,
      tipo_estudiante: c.tipo_estudiante,
      sede: c.sede,
      condicion: c.condicion,
      created_at: c.created_at,
      parent_cert_nombre: c.certificaciones?.nombre ?? "—",
      parent_participante: c.participantes
        ? { id: c.participantes.id_participante, nombre: c.participantes.nombre }
        : null,
      folio: folioCertificado(conEventos),
      emision: fechaEmisionActual(conEventos),
      vigencia: fechaVigenciaActual(conEventos),
      cronologia: conEventos.eventos.length > 1 ? cronologiaTexto(conEventos) : null,
    };
  });
}

export type PreviewCertificado = {
  idSesion: number;
  nombre: string;
  email: string;
  tipoEstudiante: string;
  proceso: "nueva" | "recertificacion";
  folioPrevisto: string;
};

/**
 * Simula (sin escribir nada) el folio que le tocaría a cada sesión si se
 * aprobara ahora mismo — para que el admin revise nombres/folios ANTES de
 * confirmar la aprobación masiva (los certificados se imprimen físicamente,
 * así que un error aquí es un error impreso).
 *
 * ⚠️ Es una previsualización: si entre esta llamada y la confirmación real
 * se aprueba a alguien más de la misma certificación desde otra pestaña, el
 * número de serie definitivo podría correrse. Uso de un solo admin a la vez,
 * riesgo aceptado.
 */
export async function previsualizarCertificados(
  supabase: SupabaseClient<Database>,
  params: { idCert: number; idsSesion: number[] }
): Promise<PreviewCertificado[]> {
  const { data: certificacion } = await supabase
    .from("certificaciones")
    .select("prefijo, serie_inicial, sede")
    .eq("id_cert", params.idCert)
    .single();

  if (!certificacion || params.idsSesion.length === 0) return [];

  const { data: sesiones } = await supabase
    .from("exam_sesiones")
    .select("id_sesion, parent_part, tipo_estudiante, email_cli, participantes(nombre)")
    .in("id_sesion", params.idsSesion);

  if (!sesiones) return [];

  const parentParts = sesiones
    .map((s) => s.parent_part)
    .filter((p): p is number => p != null);

  const { data: existentes } = await supabase
    .from("certificados")
    .select("parent_participante, numero_serie, certificado_eventos(id_evento)")
    .eq("parent_cert", params.idCert)
    .in("parent_participante", parentParts.length ? parentParts : [-1]);

  const existentesPorParticipante = new Map(
    (existentes ?? []).map((c) => [c.parent_participante, c])
  );

  // Mismo fallback por correo que emitirCertificado() — para que la vista
  // previa ya muestre "recertificación" en vez de "nueva" cuando el folio
  // histórico todavía no está ligado por ID (se liga solo al confirmar).
  // Se compara en JS (no en la query) porque el `.eq`/`.in` de Postgres es
  // sensible a mayúsculas y los correos importados no siempre vienen en
  // minúsculas.
  const { data: historicosSinLigar } = await supabase
    .from("certificados")
    .select("email, numero_serie, certificado_eventos(id_evento)")
    .eq("parent_cert", params.idCert)
    .is("parent_participante", null);

  const existentesPorCorreo = new Map(
    (historicosSinLigar ?? []).map((c) => [c.email.toLowerCase(), c])
  );

  const { data: ultimo } = await supabase
    .from("certificados")
    .select("numero_serie")
    .eq("parent_cert", params.idCert)
    .order("numero_serie", { ascending: false })
    .limit(1)
    .maybeSingle();

  let siguienteNumero = ultimo ? ultimo.numero_serie + 1 : certificacion.serie_inicial;
  const anio = new Date().getFullYear();
  const sesionesPorId = new Map(sesiones.map((s) => [s.id_sesion, s]));

  const resultado: PreviewCertificado[] = [];

  for (const idSesion of params.idsSesion) {
    const sesion = sesionesPorId.get(idSesion);
    if (!sesion || !sesion.parent_part || !sesion.participantes) continue;

    const existente =
      existentesPorParticipante.get(sesion.parent_part) ??
      existentesPorCorreo.get(sesion.email_cli.toLowerCase());
    const esNuevo = !existente;
    const numeroSerie = existente ? existente.numero_serie : siguienteNumero++;
    const eventosPrevios = existente?.certificado_eventos?.length ?? 0;

    const numero = String(numeroSerie).padStart(3, "0");
    const base = `${certificacion.prefijo}/${sesion.tipo_estudiante}-${anio}/${numero}${certificacion.sede}`;
    const folioPrevisto = eventosPrevios > 0 ? `${base}-R${anio}` : base;

    resultado.push({
      idSesion,
      nombre: sesion.participantes.nombre,
      email: sesion.email_cli,
      tipoEstudiante: sesion.tipo_estudiante,
      proceso: esNuevo ? "nueva" : "recertificacion",
      folioPrevisto,
    });
  }

  return resultado;
}

function formatFechaExcel(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-MX", {
    dateStyle: "medium",
    timeZone: "America/Mexico_City",
  });
}

function estaVencido(vigencia: string | null): boolean {
  if (!vigencia) return false;
  return new Date(vigencia).getTime() < Date.now();
}

/** Filas del Excel de certificados — mismos campos que la tabla del admin, sin la clave primaria. */
export function filasCertificadosParaExcel(
  filas: FilaCertificado[],
  { mostrarCertificacion = true }: { mostrarCertificacion?: boolean } = {}
) {
  return filas.map((f) => ({
    folio: f.folio,
    nombre: f.nombre,
    email: f.email,
    ...(mostrarCertificacion ? { certificacion: f.parent_cert_nombre } : {}),
    prefijo: f.prefijo,
    numero_serie: f.numero_serie,
    tipo_estudiante: f.tipo_estudiante,
    sede: f.sede,
    condicion: f.condicion ? "Activo" : "Inactivo",
    fecha_emision: formatFechaExcel(f.emision),
    vigencia: formatFechaExcel(f.vigencia),
    estado_vigencia: f.vigencia ? (estaVencido(f.vigencia) ? "Vencido" : "Vigente") : "",
    cronologia: f.cronologia ?? "",
    participante_del_sistema: f.parent_participante?.nombre ?? "",
    alta: formatFechaExcel(f.created_at),
  }));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ResultadoBusquedaCertificado = {
  id_certificado: number;
  codigo_validacion: string;
  nombre: string;
  certificacion: string | null;
  folio: string;
};

/**
 * Búsqueda pública previa al validador (/validar) — solo dos formas de
 * entrada, a propósito:
 *  - UUID exacto (el código del QR/certificado — quien lo tiene, ya tiene
 *    acceso legítimo a esa info).
 *  - Correo (pasa por el flujo de código OTP en /validar — ver
 *    src/app/validar/actions.ts — nunca se expone directo sin verificar).
 *
 * Deliberadamente NO se busca por folio ni por número de certificado: ambos
 * son enumerables (numero_serie es un entero secuencial chico, y el folio
 * sigue un patrón predecible) — permitirlo habría dejado recorrer el
 * catálogo completo de nombres/certificaciones sin saber nada de nadie de
 * antemano, justo lo que el UUID no adivinable buscaba evitar.
 */
export async function buscarCertificados(
  supabase: SupabaseClient<Database>,
  consultaCruda: string
): Promise<ResultadoBusquedaCertificado[]> {
  const consulta = consultaCruda.trim();
  if (!consulta) return [];

  const baseSelect = "*, certificaciones(nombre), certificado_eventos(*)";

  type CertificadoConJoins = Tables<"certificados"> & {
    certificaciones: { nombre: string } | null;
    certificado_eventos: Tables<"certificado_eventos">[];
  };

  let filas: CertificadoConJoins[] = [];

  if (UUID_RE.test(consulta)) {
    const { data } = await supabase
      .from("certificados")
      .select(baseSelect)
      .eq("codigo_validacion", consulta)
      .order("fecha_emision", { ascending: true, foreignTable: "certificado_eventos" });
    filas = (data ?? []) as typeof filas;
  } else if (consulta.includes("@")) {
    const { data } = await supabase
      .from("certificados")
      .select(baseSelect)
      .ilike("email", consulta)
      .order("fecha_emision", { ascending: true, foreignTable: "certificado_eventos" });
    filas = (data ?? []) as typeof filas;
  }

  return filas.map((c) => {
    const conEventos: CertificadoConEventos = { certificado: c, eventos: c.certificado_eventos ?? [] };
    return {
      id_certificado: c.id_certificado,
      codigo_validacion: c.codigo_validacion,
      nombre: c.nombre,
      certificacion: c.certificaciones?.nombre ?? null,
      folio: folioCertificado(conEventos),
    };
  });
}
