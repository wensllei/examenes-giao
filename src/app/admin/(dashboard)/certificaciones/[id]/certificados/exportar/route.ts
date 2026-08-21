import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { obtenerFilasCertificados, filasCertificadosParaExcel } from "@/lib/exam/certificados";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const idCert = Number(id);

  // ?ids=1,2,3 (de la selección en la tabla) — sin el parámetro, exporta
  // todo lo de esta certificación.
  const idsParam = new URL(request.url).searchParams.get("ids");
  const ids = idsParam
    ? idsParam
        .split(",")
        .map((s) => Number(s))
        .filter((n) => !Number.isNaN(n))
    : undefined;

  const supabase = createAdminClient();

  const { data: certificacion } = await supabase
    .from("certificaciones")
    .select("nombre, prefijo")
    .eq("id_cert", idCert)
    .single();

  const filas = await obtenerFilasCertificados(supabase, { idCert, ids });

  const hoja = XLSX.utils.json_to_sheet(
    filasCertificadosParaExcel(filas, { mostrarCertificacion: false })
  );
  hoja["!cols"] = [
    { wch: 22 }, // folio
    { wch: 32 }, // nombre
    { wch: 30 }, // email
    { wch: 10 }, // prefijo
    { wch: 10 }, // numero_serie
    { wch: 8 }, // tipo_estudiante
    { wch: 8 }, // sede
    { wch: 10 }, // condicion
    { wch: 14 }, // fecha_emision
    { wch: 14 }, // vigencia
    { wch: 12 }, // estado_vigencia
    { wch: 20 }, // cronologia
    { wch: 26 }, // participante_del_sistema
    { wch: 14 }, // alta
  ];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "certificados");

  const buffer = XLSX.write(libro, { type: "buffer", bookType: "xlsx" });
  const nombreArchivo = `certificados-${(certificacion?.prefijo ?? "certificacion").toLowerCase()}.xlsx`;

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombreArchivo}"`,
    },
  });
}
