import { requireAdmin } from "@/lib/supabase/require-admin";
import { validarFuenteUrl } from "@/lib/diplomas/generar-diploma";

/** Prueba en vivo de una URL de fuente personalizada — usada por el picker
 * para mostrar el check verde/rojo mientras el admin pega la URL, antes de
 * guardar la plantilla. */
export async function POST(request: Request) {
  await requireAdmin();

  const { url } = await request.json();
  if (typeof url !== "string" || !url.trim()) {
    return Response.json({ ok: false, error: "Falta la URL." }, { status: 400 });
  }

  const resultado = await validarFuenteUrl(url);
  return Response.json(resultado);
}
