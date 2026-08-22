import JSZip from "jszip";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generarQrConCodigoPng, urlValidacion } from "@/lib/qr";

/**
 * Descarga masiva de QRs — para el equipo de diseño, que los imprime en el
 * certificado físico. `?ids=1,2,3` (de la selección con checkboxes en la
 * tabla de certificados); sin selección no genera nada (evita un ZIP de
 * cientos de imágenes por accidente).
 */
export async function GET(request: Request) {
  await requireAdmin();

  const idsParam = new URL(request.url).searchParams.get("ids");
  const ids = (idsParam ?? "")
    .split(",")
    .map((s) => Number(s))
    .filter((n) => !Number.isNaN(n));

  if (ids.length === 0) {
    return new Response("Selecciona al menos un certificado.", { status: 400 });
  }

  const supabase = createAdminClient();
  const { data: certificados } = await supabase
    .from("certificados")
    .select("id_certificado, prefijo, numero_serie, codigo_validacion")
    .in("id_certificado", ids);

  if (!certificados || certificados.length === 0) {
    return new Response("No se encontraron certificados.", { status: 404 });
  }

  const zip = new JSZip();
  const nombresUsados = new Set<string>();

  for (const c of certificados) {
    const png = await generarQrConCodigoPng(urlValidacion(c.codigo_validacion), c.codigo_validacion);
    let nombre = `${c.prefijo}-${String(c.numero_serie).padStart(3, "0")}.png`;
    // Por si dos certificados comparten prefijo+numero_serie (no debería,
    // pero es unique en DB — esto es solo defensa extra para el nombre de archivo).
    if (nombresUsados.has(nombre)) {
      nombre = `${c.prefijo}-${String(c.numero_serie).padStart(3, "0")}-${c.id_certificado}.png`;
    }
    nombresUsados.add(nombre);
    zip.file(nombre, png);
  }

  const buffer = await zip.generateAsync({ type: "nodebuffer" });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="qrs-certificados.zip"`,
    },
  });
}
