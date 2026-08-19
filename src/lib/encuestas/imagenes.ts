import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Sube una imagen al bucket "encuestas-imagenes" y devuelve su URL pública.
 * Se usa tanto para la imagen que el admin adjunta a una pregunta como para
 * la que un encuestado sube como respuesta (tipo 'imagen').
 */
export async function subirImagenEncuesta(
  supabase: ReturnType<typeof createAdminClient>,
  carpeta: string,
  file: File
): Promise<string | null> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${carpeta}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("encuestas-imagenes")
    .upload(path, file, { upsert: true, contentType: file.type || undefined });

  if (error) {
    console.error("[subirImagenEncuesta]", error);
    return null;
  }

  const { data } = supabase.storage.from("encuestas-imagenes").getPublicUrl(path);
  return data.publicUrl;
}
