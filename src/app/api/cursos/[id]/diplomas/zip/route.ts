import JSZip from "jszip";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generarPdfDeDiploma } from "@/lib/diplomas/obtener-diploma-pdf";

/** Descarga masiva de diplomas ya generados — `?ids=1,2,3` (participantes
 * seleccionados en la tabla del curso). Los que no tengan diploma emitido
 * se omiten en silencio (el admin ya ve en la tabla cuáles faltan).
 *
 * Cada PDF se nombra "N.pdf" según la posición del participante en la lista
 * completa del curso (orden de inserción = orden de las filas del Excel
 * importado, ver curso_participantes.id_participante) — no según el orden
 * en que se seleccionaron para ESTA descarga, así el número 3.pdf siempre
 * es la misma persona sin importar qué subconjunto se exporte cada vez. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const idCurso = Number(id);

  const idsParam = new URL(request.url).searchParams.get("ids");
  const ids = (idsParam ?? "")
    .split(",")
    .map((s) => Number(s))
    .filter((n) => !Number.isNaN(n));

  if (ids.length === 0) {
    return new Response("Selecciona al menos un participante.", { status: 400 });
  }

  const supabase = createAdminClient();

  const { data: ordenCurso } = await supabase
    .from("curso_participantes")
    .select("id_participante")
    .eq("parent_curso", idCurso)
    .order("id_participante", { ascending: true });

  const posicionPorId = new Map<number, number>();
  (ordenCurso ?? []).forEach((p, i) => posicionPorId.set(p.id_participante, i + 1));

  const zip = new JSZip();
  const nombresUsados = new Set<string>();
  let alguno = false;

  try {
    for (const idParticipante of ids) {
      const resultado = await generarPdfDeDiploma(supabase, idParticipante);
      if (!resultado) continue;
      alguno = true;

      const numero = posicionPorId.get(idParticipante);
      let nombre = numero ? `${numero}.pdf` : resultado.nombreArchivo;
      if (nombresUsados.has(nombre)) {
        nombre = `${nombre.replace(/\.pdf$/, "")}-${idParticipante}.pdf`;
      }
      nombresUsados.add(nombre);
      zip.file(nombre, resultado.pdf);
    }
  } catch (err) {
    // Si la plantilla usa una tipografía personalizada (Google Fonts) y
    // falla la descarga, el error es el mismo para los 300 — se corta aquí
    // con un mensaje claro en vez de un 500 genérico.
    console.error("[diplomas/zip]", err);
    const mensaje = err instanceof Error ? err.message : "No se pudieron generar los diplomas.";
    return new Response(mensaje, { status: 500 });
  }

  if (!alguno) {
    return new Response("Ninguno de los seleccionados tiene diploma generado.", {
      status: 404,
    });
  }

  const buffer = await zip.generateAsync({ type: "nodebuffer" });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="diplomas.zip"`,
    },
  });
}
