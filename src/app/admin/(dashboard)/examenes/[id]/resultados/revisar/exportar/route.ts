import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { previsualizarCertificados } from "@/lib/exam/certificados";

const TIPO_LABELS: Record<string, string> = { R: "Regular", S: "Suficiencia" };
const PROCESO_LABELS: Record<string, string> = {
  nueva: "Nueva certificación",
  recertificacion: "Recertificación",
};

/** Lista para diseño/imprenta: folio, nombre, email de los certificados que se van a emitir. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const examId = Number(id);

  const url = new URL(request.url);
  const idsSesion = url.searchParams
    .getAll("sesion")
    .map(Number)
    .filter((n) => !Number.isNaN(n));

  const supabase = createAdminClient();
  const { data: examen } = await supabase
    .from("examenes")
    .select("titulo, parent_cert")
    .eq("id_exam", examId)
    .single();

  const filas = examen
    ? await previsualizarCertificados(supabase, {
        idCert: examen.parent_cert,
        idsSesion,
      })
    : [];

  const hoja = XLSX.utils.json_to_sheet(
    filas.map((f) => ({
      folio: f.folioPrevisto,
      nombre: f.nombre,
      email: f.email,
      tipo: TIPO_LABELS[f.tipoEstudiante] ?? f.tipoEstudiante,
      proceso: PROCESO_LABELS[f.proceso] ?? f.proceso,
    }))
  );
  hoja["!cols"] = [
    { wch: 22 }, // folio
    { wch: 32 }, // nombre
    { wch: 30 }, // email
    { wch: 14 }, // tipo
    { wch: 20 }, // proceso
  ];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "certificados a emitir");

  const buffer = XLSX.write(libro, { type: "buffer", bookType: "xlsx" });
  const nombreArchivo = `certificados-a-emitir-${(examen?.titulo ?? "examen").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.xlsx`;

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombreArchivo}"`,
    },
  });
}
