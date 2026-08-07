"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  crearSesionSiNecesario,
  generarPassword,
  enviarCredencialesSiAplica,
} from "@/lib/exam/credenciales";
import type { ActionState, FormActionState } from "@/lib/action-state";

export type ParticipanteFormState = FormActionState;

/** Resultado de una acción puntual (generar/reenviar/nuevo intento) — para
 * mostrar feedback real en la UI en vez de que el botón no parezca hacer
 * nada. */
export type AccionState = ActionState;
const accionInicial: AccionState = { success: true, message: null };

const TIPOS_ESTUDIANTE = ["R", "S"] as const;
const FORMAS_PAGO = ["transferencia", "cortesia"] as const;
const ESTADOS_PAGO = ["pendiente", "pagado", "cortesia", "fallido"] as const;

type ParticipanteInput = {
  parent_exam: number;
  nombre: string;
  email: string;
  tipo_estudiante: (typeof TIPOS_ESTUDIANTE)[number];
  monto: number | null;
  forma_pago: (typeof FORMAS_PAGO)[number] | null;
  stat_pag: (typeof ESTADOS_PAGO)[number];
  fecha_pago: string | null;
  notas: string | null;
};

function parseParticipanteInput(
  formData: FormData,
  parentExam: number
): ParticipanteInput | { error: string } {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const tipo_estudiante = String(formData.get("tipo_estudiante") ?? "S");
  const montoRaw = String(formData.get("monto") ?? "").trim();
  const forma_pago = String(formData.get("forma_pago") ?? "");
  const stat_pag = String(formData.get("stat_pag") ?? "pagado");
  const fecha_pago = String(formData.get("fecha_pago") ?? "").trim();
  const notas = String(formData.get("notas") ?? "").trim();

  if (!nombre) return { error: "El nombre es obligatorio." };
  if (!email || !email.includes("@")) {
    return { error: "Ingresa un correo electrónico válido." };
  }
  if (!TIPOS_ESTUDIANTE.includes(tipo_estudiante as (typeof TIPOS_ESTUDIANTE)[number])) {
    return { error: "Tipo de participante inválido." };
  }
  if (!ESTADOS_PAGO.includes(stat_pag as (typeof ESTADOS_PAGO)[number])) {
    return { error: "Estado de pago inválido." };
  }
  if (forma_pago && !FORMAS_PAGO.includes(forma_pago as (typeof FORMAS_PAGO)[number])) {
    return { error: "Forma de pago inválida." };
  }

  const monto = montoRaw ? Number(montoRaw) : null;
  if (monto !== null && (Number.isNaN(monto) || monto < 0)) {
    return { error: "El monto debe ser un número mayor o igual a 0." };
  }

  return {
    parent_exam: parentExam,
    nombre,
    email,
    tipo_estudiante: tipo_estudiante as (typeof TIPOS_ESTUDIANTE)[number],
    monto,
    forma_pago: (forma_pago || null) as ParticipanteInput["forma_pago"],
    stat_pag: stat_pag as (typeof ESTADOS_PAGO)[number],
    fecha_pago: fecha_pago || null,
    notas: notas || null,
  };
}

export async function createParticipante(
  _prevState: ParticipanteFormState,
  formData: FormData
): Promise<ParticipanteFormState> {
  await requireAdmin();

  const parentExam = Number(formData.get("parent_exam"));
  if (!parentExam || Number.isNaN(parentExam)) {
    return { error: "Examen inválido." };
  }

  const parsed = parseParticipanteInput(formData, parentExam);
  if ("error" in parsed) return { error: parsed.error };

  // Checkbox del form: "notificar" — si viene desmarcado, se generan las
  // credenciales igual (para que ya existan cuando se decida notificar
  // después, individual o por el botón de "Notificar a todos"), pero NO se
  // manda el correo automático al crear.
  const notificar = formData.get("notificar") === "on";

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("participantes")
    .insert(parsed)
    .select("*")
    .single();

  if (error) {
    console.error("[createParticipante]", error);
    return { error: "No se pudo crear el participante." };
  }

  // Generar credenciales al crear es automático para cualquiera que ya
  // esté pagado o sea cortesía — en fase 1 se asume que a estas alturas ya
  // cobraste fuera del sistema. Si queda "pendiente" o "fallido" (ej.
  // transferencia sin confirmar), no se generan credenciales todavía.
  if (parsed.stat_pag === "pagado" || parsed.stat_pag === "cortesia") {
    try {
      const { sesion } = await crearSesionSiNecesario(supabase, {
        parent_exam: parsed.parent_exam,
        parent_part: data.id_participante,
        email: parsed.email,
        tipo_estudiante: parsed.tipo_estudiante,
      });

      if (notificar) {
        await enviarCredencialesSiAplica(supabase, {
          idSesion: sesion.id_sesion,
          parentExam: parsed.parent_exam,
          email: parsed.email,
          nombre: parsed.nombre,
          password: sesion.password_exam,
        });
      }
    } catch (err) {
      console.error("[createParticipante] crearSesionSiNecesario", err);
    }
  }

  revalidatePath(`/admin/examenes/${parentExam}/participantes`);
  return {
    error: null,
    success: true,
    message: "Participante creado.",
    redirectTo: `/admin/examenes/${parentExam}/participantes`,
  };
}

export async function updateParticipante(
  _prevState: ParticipanteFormState,
  formData: FormData
): Promise<ParticipanteFormState> {
  await requireAdmin();

  const id_participante = Number(formData.get("id_participante"));
  const parentExam = Number(formData.get("parent_exam"));
  if (!id_participante || Number.isNaN(id_participante) || !parentExam) {
    return { error: "Participante inválido." };
  }

  const parsed = parseParticipanteInput(formData, parentExam);
  if ("error" in parsed) return { error: parsed.error };

  const { parent_exam: _ignored, ...actualizables } = parsed;

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("participantes")
    .update(actualizables)
    .eq("id_participante", id_participante);

  // Si al editar el pago queda "pagado"/"cortesía" y todavía no tiene
  // ninguna sesión, se generan credenciales ahora — ej. cuando se confirma
  // una transferencia que antes estaba "pendiente" (igual que GIAO v8:
  // confirmar pago dispara el envío de credenciales).
  if (!error && (parsed.stat_pag === "pagado" || parsed.stat_pag === "cortesia")) {
    const { count } = await supabase
      .from("exam_sesiones")
      .select("id_sesion", { count: "exact", head: true })
      .eq("parent_part", id_participante);

    if (!count) {
      try {
        const { sesion } = await crearSesionSiNecesario(supabase, {
          parent_exam: parentExam,
          parent_part: id_participante,
          email: parsed.email,
          tipo_estudiante: parsed.tipo_estudiante,
        });
        await enviarCredencialesSiAplica(supabase, {
          idSesion: sesion.id_sesion,
          parentExam,
          email: parsed.email,
          nombre: parsed.nombre,
          password: sesion.password_exam,
        });
      } catch (err) {
        console.error("[updateParticipante] crearSesionSiNecesario", err);
      }
    }
  }

  if (error) {
    console.error("[updateParticipante]", error);
    return { error: "No se pudo actualizar el participante." };
  }

  revalidatePath(`/admin/examenes/${parentExam}/participantes`);
  return {
    error: null,
    success: true,
    message: "Cambios guardados.",
    redirectTo: `/admin/examenes/${parentExam}/participantes`,
  };
}

/** Genera credenciales solo si el participante todavía no tiene ninguna sesión. */
export async function generarCredenciales(
  id_participante: number,
  _prevState: AccionState,
  _formData: FormData
): Promise<AccionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: participante } = await supabase
    .from("participantes")
    .select("*")
    .eq("id_participante", id_participante)
    .single();

  if (!participante) {
    return { success: false, message: "No se encontró el participante." };
  }

  const { sesion } = await crearSesionSiNecesario(supabase, {
    parent_exam: participante.parent_exam,
    parent_part: participante.id_participante,
    email: participante.email,
    tipo_estudiante: participante.tipo_estudiante,
  });

  const resultado = await enviarCredencialesSiAplica(supabase, {
    idSesion: sesion.id_sesion,
    parentExam: participante.parent_exam,
    email: participante.email,
    nombre: participante.nombre,
    password: sesion.password_exam,
  });

  revalidatePath(`/admin/examenes/${participante.parent_exam}/participantes`);

  return resultado.ok
    ? { success: true, message: "Credenciales generadas y correo enviado." }
    : {
        success: false,
        message: `Credenciales generadas, pero el correo no se pudo enviar: ${resultado.error ?? "error desconocido"}.`,
      };
}

/**
 * Reenvía el correo con la contraseña de la sesión más reciente (sin crear
 * una nueva) — para cuando ya tiene credenciales pero no le llegó el correo.
 */
export async function reenviarCredenciales(
  id_sesion: number,
  _prevState: AccionState,
  _formData: FormData
): Promise<AccionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("*, participantes(nombre, parent_exam)")
    .eq("id_sesion", id_sesion)
    .single();

  if (!sesion || !sesion.participantes) {
    return { success: false, message: "No se encontró la sesión." };
  }

  const resultado = await enviarCredencialesSiAplica(supabase, {
    idSesion: sesion.id_sesion,
    parentExam: sesion.parent_exam,
    email: sesion.email_cli,
    nombre: sesion.participantes.nombre,
    password: sesion.password_exam,
  });

  revalidatePath(`/admin/examenes/${sesion.parent_exam}/participantes`);

  return resultado.ok
    ? { success: true, message: "Correo reenviado correctamente." }
    : { success: false, message: `No se pudo enviar el correo: ${resultado.error ?? "error desconocido"}.` };
}

/**
 * Concede un intento adicional: SIEMPRE crea una sesión nueva (a diferencia
 * de generarCredenciales, que reutiliza una sin iniciar si ya existe) — para
 * cuando el participante reporta un error/problema y necesita repetir.
 *
 * Mantiene la MISMA contraseña de su primer intento (no genera una nueva) —
 * así el participante no tiene que aprender credenciales distintas cada vez.
 */
export async function crearNuevoIntento(
  id_participante: number,
  _prevState: AccionState,
  _formData: FormData
): Promise<AccionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: participante } = await supabase
    .from("participantes")
    .select("*")
    .eq("id_participante", id_participante)
    .single();

  if (!participante) {
    return { success: false, message: "No se encontró el participante." };
  }

  const { data: primeraSesion } = await supabase
    .from("exam_sesiones")
    .select("password_exam")
    .eq("parent_part", id_participante)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const password = primeraSesion?.password_exam ?? generarPassword();
  const { data: sesion, error } = await supabase
    .from("exam_sesiones")
    .insert({
      parent_exam: participante.parent_exam,
      parent_part: participante.id_participante,
      email_cli: participante.email,
      tipo_estudiante: participante.tipo_estudiante,
      password_exam: password,
    })
    .select("*")
    .single();

  if (error || !sesion) {
    console.error("[crearNuevoIntento]", error);
    return { success: false, message: "No se pudo crear el nuevo intento." };
  }

  const resultado = await enviarCredencialesSiAplica(supabase, {
    idSesion: sesion.id_sesion,
    parentExam: participante.parent_exam,
    email: participante.email,
    nombre: participante.nombre,
    password,
  });

  revalidatePath(`/admin/examenes/${participante.parent_exam}/participantes`);

  return resultado.ok
    ? { success: true, message: "Nuevo intento creado y correo enviado." }
    : {
        success: false,
        message: `Nuevo intento creado, pero el correo no se pudo enviar: ${resultado.error ?? "error desconocido"}.`,
      };
}

/**
 * Elimina un participante — para corregir un alta con datos equivocados
 * (correo mal escrito, nombre incorrecto, etc.). Se bloquea SOLO si algún
 * intento suyo ya se inició de verdad (iniciado_en no nulo) — ahí sí hay
 * historial real que no se puede perder, igual que GIAO v8. Si sus
 * sesiones existen pero nunca se iniciaron (típico: credenciales
 * autogeneradas para datos que resultaron incorrectos), se borran junto
 * con el participante — si no, esas credenciales viejas seguirían
 * funcionando para entrar al examen aunque el participante ya no exista.
 */
export async function eliminarParticipante(
  id_participante: number,
  parentExam: number,
  _prevState: AccionState,
  _formData: FormData
): Promise<AccionState> {
  await requireAdmin();

  const supabase = createAdminClient();

  const { data: sesiones } = await supabase
    .from("exam_sesiones")
    .select("id_sesion, iniciado_en")
    .eq("parent_part", id_participante);

  const yaPresento = (sesiones ?? []).some((s) => s.iniciado_en !== null);

  if (yaPresento) {
    return {
      success: false,
      message: "No se puede eliminar: ya presentó (o está presentando) el examen.",
    };
  }

  if (sesiones && sesiones.length > 0) {
    await supabase
      .from("exam_sesiones")
      .delete()
      .in("id_sesion", sesiones.map((s) => s.id_sesion));
  }

  const { error } = await supabase
    .from("participantes")
    .delete()
    .eq("id_participante", id_participante);

  revalidatePath(`/admin/examenes/${parentExam}/participantes`);

  if (error) {
    console.error("[eliminarParticipante]", error);
    return { success: false, message: "No se pudo eliminar el participante." };
  }

  return { success: true, message: "Participante eliminado." };
}

/**
 * Notifica (o re-notifica) a TODOS los participantes de este examen que
 * tengan sesión pero email_enviado=false — para no tener que darle
 * "Reenviar" uno por uno cuando se decide notificar más tarde.
 */
export async function notificarTodosPendientes(
  examId: number,
  _prevState: AccionState,
  _formData: FormData
): Promise<AccionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: sesiones } = await supabase
    .from("exam_sesiones")
    .select("id_sesion, email_cli, password_exam, participantes(nombre)")
    .eq("parent_exam", examId)
    .eq("email_enviado", false);

  if (!sesiones || sesiones.length === 0) {
    return { success: true, message: "No había nadie pendiente de notificar." };
  }

  let enviados = 0;
  let fallidos = 0;

  for (const s of sesiones) {
    if (!s.participantes) continue;
    const resultado = await enviarCredencialesSiAplica(supabase, {
      idSesion: s.id_sesion,
      parentExam: examId,
      email: s.email_cli,
      nombre: s.participantes.nombre,
      password: s.password_exam,
    });
    if (resultado.ok) enviados++;
    else fallidos++;
  }

  revalidatePath(`/admin/examenes/${examId}/participantes`);

  return {
    success: fallidos === 0,
    message:
      fallidos === 0
        ? `Se notificó a ${enviados} participante${enviados === 1 ? "" : "s"}.`
        : `Se notificó a ${enviados}, pero ${fallidos} falló${fallidos === 1 ? "" : "aron"}.`,
  };
}
