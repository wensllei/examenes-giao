"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "@/lib/action-state";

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
  const { error } = await supabase
    .from("certificados")
    .update({ condicion: nuevoValor })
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
