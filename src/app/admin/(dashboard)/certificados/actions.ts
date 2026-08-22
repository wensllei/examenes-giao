"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { calcularFirmaCertificado } from "@/lib/exam/firma-certificado";
import type { ActionState, FormActionState } from "@/lib/action-state";

export type CertificadoFormState = FormActionState;

/**
 * Activa/desactiva manualmente un certificado (revocación). No borra nada
 * ni toca su cronología — solo el flag que se muestra como Activo/Inactivo
 * en el folio.
 */
export async function toggleCondicionCertificado(
  id_certificado: number,
  nuevoValor: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: actual } = await supabase
    .from("certificados")
    .select("*")
    .eq("id_certificado", id_certificado)
    .single();

  if (!actual) {
    return { success: false, message: "No se encontró el certificado." };
  }

  // condicion es parte de la firma de integridad — sin recalcularla, este
  // mismo toggle (una edición legítima vía la app) haría que el validador
  // marque el certificado como "alterado" por error.
  const firma_integridad = calcularFirmaCertificado({ ...actual, condicion: nuevoValor });

  const { error } = await supabase
    .from("certificados")
    .update({ condicion: nuevoValor, firma_integridad })
    .eq("id_certificado", id_certificado);

  revalidatePath("/admin/certificados");
  revalidatePath("/admin/certificaciones");

  if (error) {
    console.error("[toggleCondicionCertificado]", error);
    return { success: false, message: "No se pudo cambiar la condición." };
  }

  return {
    success: true,
    message: nuevoValor ? "Certificado activado." : "Certificado desactivado.",
  };
}

/**
 * Edición completa de un certificado — pensado para correcciones puntuales
 * (ej. una persona que cambia de correo y quiere que su folio histórico
 * quede con el dato correcto), no para el flujo normal de emisión.
 */
export async function actualizarCertificado(
  id_certificado: number,
  volverHref: string,
  _prevState: CertificadoFormState,
  formData: FormData
): Promise<CertificadoFormState> {
  await requireAdmin();

  const nombre = String(formData.get("nombre") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const prefijo = String(formData.get("prefijo") ?? "").trim();
  const numero_serie = Number(formData.get("numero_serie"));
  const tipo_estudiante = String(formData.get("tipo_estudiante") ?? "").trim();
  const sede = String(formData.get("sede") ?? "").trim();
  const condicion = formData.get("condicion") === "on";
  const parent_cert = Number(formData.get("parent_cert"));
  const parentParticipanteRaw = String(formData.get("parent_participante") ?? "").trim();

  if (!nombre) return { error: "El nombre es obligatorio." };
  if (!email || !email.includes("@")) {
    return { error: "Ingresa un correo electrónico válido." };
  }
  if (!prefijo) return { error: "El prefijo es obligatorio." };
  if (!Number.isInteger(numero_serie) || numero_serie < 1) {
    return { error: "El número de serie debe ser un entero positivo." };
  }
  if (!tipo_estudiante) return { error: "El tipo de estudiante es obligatorio." };
  if (!sede) return { error: "La sede es obligatoria." };
  if (!parent_cert || Number.isNaN(parent_cert)) {
    return { error: "Selecciona una certificación." };
  }

  let parent_participante: number | null = null;
  if (parentParticipanteRaw) {
    const n = Number(parentParticipanteRaw);
    if (!Number.isInteger(n) || n < 1) {
      return { error: "El ID de participante debe ser un entero positivo o quedar vacío." };
    }
    parent_participante = n;
  }

  const supabase = createAdminClient();
  const firma_integridad = calcularFirmaCertificado({
    id_certificado,
    nombre,
    email,
    prefijo,
    numero_serie,
    tipo_estudiante,
    sede,
    condicion,
    parent_cert,
    parent_participante,
  });
  const { error } = await supabase
    .from("certificados")
    .update({
      nombre,
      email,
      prefijo,
      numero_serie,
      tipo_estudiante,
      sede,
      condicion,
      parent_cert,
      parent_participante,
      firma_integridad,
    })
    .eq("id_certificado", id_certificado);

  if (error) {
    console.error("[actualizarCertificado]", error);
    // Duplicado de (prefijo, numero_serie) u otra restricción de la tabla.
    return { error: "No se pudo guardar: revisa que el número de serie no esté repetido." };
  }

  revalidatePath("/admin/certificados");
  revalidatePath("/admin/certificaciones");

  return {
    error: null,
    success: true,
    message: "Certificado actualizado.",
    redirectTo: volverHref,
  };
}
