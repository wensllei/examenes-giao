"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export type CertFormState = { error: string | null };

type CertInput = {
  nombre: string;
  prefijo: string;
  sede: string;
  serie_inicial: number;
  descripcion: string | null;
};

function parseCertInput(formData: FormData): CertInput | { error: string } {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const prefijo = String(formData.get("prefijo") ?? "")
    .trim()
    .toUpperCase();
  const sede = String(formData.get("sede") ?? "").trim() || "MX";
  const serieRaw = String(formData.get("serie_inicial") ?? "").trim();
  const serie_inicial = serieRaw ? Number(serieRaw) : 1;
  const descripcion = String(formData.get("descripcion") ?? "").trim();

  if (!nombre) return { error: "El nombre es obligatorio." };
  if (!prefijo) return { error: "El prefijo es obligatorio." };
  if (!Number.isInteger(serie_inicial) || serie_inicial < 1) {
    return { error: "La serie inicial debe ser un número entero mayor a 0." };
  }

  return { nombre, prefijo, sede, serie_inicial, descripcion: descripcion || null };
}

export async function createCertificacion(
  _prevState: CertFormState,
  formData: FormData
): Promise<CertFormState> {
  await requireAdmin();

  const parsed = parseCertInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { error } = await supabase.from("certificaciones").insert(parsed);

  if (error) {
    if (error.code === "23505") {
      return {
        error: `Ya existe una certificación con el prefijo "${parsed.prefijo}".`,
      };
    }
    console.error("[createCertificacion]", error);
    return { error: "No se pudo crear la certificación." };
  }

  revalidatePath("/admin/certificaciones");
  redirect("/admin/certificaciones");
}

export async function updateCertificacion(
  _prevState: CertFormState,
  formData: FormData
): Promise<CertFormState> {
  await requireAdmin();

  const idRaw = formData.get("id_cert");
  const id_cert = Number(idRaw);
  if (!idRaw || Number.isNaN(id_cert)) {
    return { error: "Certificación inválida." };
  }

  const parsed = parseCertInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("certificaciones")
    .update(parsed)
    .eq("id_cert", id_cert);

  if (error) {
    if (error.code === "23505") {
      return {
        error: `Ya existe una certificación con el prefijo "${parsed.prefijo}".`,
      };
    }
    console.error("[updateCertificacion]", error);
    return { error: "No se pudo actualizar la certificación." };
  }

  revalidatePath("/admin/certificaciones");
  redirect("/admin/certificaciones");
}

export async function toggleActivoCertificacion(
  id_cert: number,
  nuevoValor: boolean
) {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase
    .from("certificaciones")
    .update({ activo: nuevoValor })
    .eq("id_cert", id_cert);

  revalidatePath("/admin/certificaciones");
}
