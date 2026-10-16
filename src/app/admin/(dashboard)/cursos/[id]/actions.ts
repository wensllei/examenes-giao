"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState, FormActionState } from "@/lib/action-state";
import { calcularFirmaDiploma } from "@/lib/exam/firma-diploma";
import type { Tables } from "@/lib/supabase/database.types";
import { enviarDiplomaEmail } from "@/lib/email/enviar-diploma";

export type ParticipanteCursoFormState = FormActionState;

/** Lista liviana de participantes de un curso — usada por el picker de
 * plantillas para ofrecer "previsualizar con esta persona" sin tener que
 * cargar toda la fila de cada uno. */
export async function listarParticipantesCurso(
  idCurso: number
): Promise<{ id_participante: number; nombre: string }[]> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("curso_participantes")
    .select("id_participante, nombre")
    .eq("parent_curso", idCurso)
    .order("nombre", { ascending: true });

  return data ?? [];
}

export async function crearParticipanteCurso(
  idCurso: number,
  _prevState: ParticipanteCursoFormState,
  formData: FormData
): Promise<ParticipanteCursoFormState> {
  await requireAdmin();

  // NFC: ver comentario en cursos/actions.ts — evita que acentos
  // "descompuestos" rompan la generación del PDF del diploma.
  const nombre = String(formData.get("nombre") ?? "").trim().normalize("NFC");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const notas = String(formData.get("notas") ?? "").trim().normalize("NFC");

  if (!nombre) return { error: "El nombre es obligatorio." };
  if (!email || !email.includes("@")) return { error: "Correo inválido." };

  const supabase = createAdminClient();
  const { error } = await supabase.from("curso_participantes").insert({
    parent_curso: idCurso,
    nombre,
    email,
    notas: notas || null,
  });

  if (error) {
    console.error("[crearParticipanteCurso]", error);
    return { error: "No se pudo agregar al participante." };
  }

  revalidatePath(`/admin/cursos/${idCurso}`);
  return {
    error: null,
    success: true,
    message: "Participante agregado.",
    redirectTo: `/admin/cursos/${idCurso}`,
  };
}

export async function eliminarParticipanteCurso(
  idCurso: number,
  idParticipante: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("curso_participantes")
    .delete()
    .eq("id_participante", idParticipante);

  revalidatePath(`/admin/cursos/${idCurso}`);

  if (error) {
    console.error("[eliminarParticipanteCurso]", error);
    return { success: false, message: "No se pudo eliminar." };
  }
  return { success: true, message: "Participante eliminado (y su diploma, si tenía)." };
}

/** Elimina de un jalón a todos los participantes seleccionados (y sus
 * diplomas, por el ON DELETE CASCADE de la tabla diplomas). */
export async function eliminarParticipantesMasivo(
  idCurso: number,
  idsParticipantes: number[],
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  if (idsParticipantes.length === 0) {
    return { success: false, message: "No seleccionaste ningún participante." };
  }

  const supabase = createAdminClient();
  const { error, count } = await supabase
    .from("curso_participantes")
    .delete({ count: "exact" })
    .in("id_participante", idsParticipantes)
    .eq("parent_curso", idCurso);

  revalidatePath(`/admin/cursos/${idCurso}`);

  if (error) {
    console.error("[eliminarParticipantesMasivo]", error);
    return { success: false, message: "No se pudieron eliminar los participantes." };
  }
  return { success: true, message: `${count ?? 0} participante(s) eliminado(s) (y sus diplomas, si tenían).` };
}

/**
 * Emite (o re-emite) el diploma de un participante — upsert por
 * `parent_curso_part`. El código de validación, si el curso está
 * "validado por INACIEP", se conserva entre re-emisiones (no cambia el QR
 * de un diploma ya impreso solo porque se corrigió el nombre).
 */
async function emitirDiplomaParaParticipante(
  supabase: ReturnType<typeof createAdminClient>,
  curso: Tables<"cursos">,
  participante: Tables<"curso_participantes">
) {
  const { data: existente } = await supabase
    .from("diplomas")
    .select("id_diploma, codigo_validacion")
    .eq("parent_curso_part", participante.id_participante)
    .maybeSingle();

  const codigo_validacion = curso.validado_por_inaciep
    ? (existente?.codigo_validacion ?? randomUUID())
    : null;

  const base = {
    parent_curso: curso.id_curso,
    parent_curso_part: participante.id_participante,
    nombre_impreso: participante.nombre,
    titulo_curso_impreso: curso.titulo,
    codigo_validacion,
  };

  let idDiploma: number;
  if (existente) {
    await supabase.from("diplomas").update(base).eq("id_diploma", existente.id_diploma);
    idDiploma = existente.id_diploma;
  } else {
    const { data, error } = await supabase
      .from("diplomas")
      .insert(base)
      .select("id_diploma")
      .single();
    if (error || !data) throw error ?? new Error("No se pudo insertar el diploma.");
    idDiploma = data.id_diploma;
  }

  const firma_integridad = calcularFirmaDiploma({
    id_diploma: idDiploma,
    nombre_impreso: participante.nombre,
    titulo_curso_impreso: curso.titulo,
    parent_curso: curso.id_curso,
    parent_curso_part: participante.id_participante,
    codigo_validacion,
  });

  await supabase.from("diplomas").update({ firma_integridad }).eq("id_diploma", idDiploma);
}

export async function generarDiplomasMasivo(
  idCurso: number,
  idsParticipantes: number[],
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: curso } = await supabase
    .from("cursos")
    .select("*")
    .eq("id_curso", idCurso)
    .single();

  if (!curso) return { success: false, message: "Curso no encontrado." };
  if (!curso.parent_plantilla) {
    return {
      success: false,
      message: "Este curso todavía no tiene una plantilla de diploma asignada.",
    };
  }

  const { data: participantes } = await supabase
    .from("curso_participantes")
    .select("*")
    .in("id_participante", idsParticipantes)
    .eq("parent_curso", idCurso);

  if (!participantes || participantes.length === 0) {
    return { success: false, message: "No se encontraron participantes." };
  }

  let ok = 0;
  for (const p of participantes) {
    try {
      await emitirDiplomaParaParticipante(supabase, curso, p);
      ok++;
    } catch (err) {
      console.error("[generarDiplomasMasivo]", p.id_participante, err);
    }
  }

  revalidatePath(`/admin/cursos/${idCurso}`);
  return {
    success: ok === participantes.length,
    message: `${ok} de ${participantes.length} diploma(s) generado(s).`,
  };
}

export async function eliminarDiploma(
  idCurso: number,
  idParticipante: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("diplomas")
    .delete()
    .eq("parent_curso_part", idParticipante);

  revalidatePath(`/admin/cursos/${idCurso}`);

  if (error) {
    console.error("[eliminarDiploma]", error);
    return { success: false, message: "No se pudo eliminar el diploma." };
  }
  return { success: true, message: "Diploma eliminado." };
}

export async function eliminarDiplomasMasivo(
  idCurso: number,
  idsParticipantes: number[],
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  if (idsParticipantes.length === 0) {
    return { success: false, message: "No seleccionaste ningún participante." };
  }

  const supabase = createAdminClient();
  const { error, count } = await supabase
    .from("diplomas")
    .delete({ count: "exact" })
    .in("parent_curso_part", idsParticipantes);

  revalidatePath(`/admin/cursos/${idCurso}`);

  if (error) {
    console.error("[eliminarDiplomasMasivo]", error);
    return { success: false, message: "No se pudieron eliminar los diplomas." };
  }
  return { success: true, message: `${count ?? 0} diploma(s) eliminado(s).` };
}

/** Envía por correo (desde no-reply@topcompliance.org) el diploma ya
 * generado de cada participante seleccionado — los que todavía no tengan
 * diploma emitido se omiten y se reportan en el mensaje final. */
export async function enviarDiplomasPorCorreo(
  idCurso: number,
  idsParticipantes: number[],
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  if (idsParticipantes.length === 0) {
    return { success: false, message: "No seleccionaste ningún participante." };
  }

  const supabase = createAdminClient();
  const { data: curso } = await supabase
    .from("cursos")
    .select("titulo")
    .eq("id_curso", idCurso)
    .single();

  if (!curso) return { success: false, message: "Curso no encontrado." };

  const { data: participantes } = await supabase
    .from("curso_participantes")
    .select("id_participante, nombre, email, diplomas(codigo_diploma)")
    .in("id_participante", idsParticipantes)
    .eq("parent_curso", idCurso);

  if (!participantes || participantes.length === 0) {
    return { success: false, message: "No se encontraron participantes." };
  }

  let enviados = 0;
  let sinDiploma = 0;
  for (const p of participantes) {
    if (!p.diplomas) {
      sinDiploma++;
      continue;
    }
    try {
      await enviarDiplomaEmail({
        to: p.email,
        nombre: p.nombre,
        tituloCurso: curso.titulo,
        codigoDiploma: p.diplomas.codigo_diploma,
      });
      enviados++;
    } catch (err) {
      console.error("[enviarDiplomasPorCorreo]", p.id_participante, err);
    }
  }

  const fallidos = participantes.length - sinDiploma - enviados;
  let message = `${enviados} correo(s) enviado(s).`;
  if (sinDiploma > 0) message += ` ${sinDiploma} sin diploma generado (se omitieron).`;
  if (fallidos > 0) message += ` ${fallidos} fallaron al enviar.`;

  return { success: fallidos === 0, message };
}
