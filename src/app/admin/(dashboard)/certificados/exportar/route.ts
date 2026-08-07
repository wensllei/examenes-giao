import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { obtenerFilasCertificados, filasCertificadosParaExcel } from "@/lib/exam/certificados";

export async function GET() {
  await requireAdmin();

  const supabase = createAdminClient();
  const filas = await obtenerFilasCertificados(supabase);

  const hoja = XLSX.utils.json_to_sheet(filasCertificadosParaExcel(filas));
  hoja["!cols"] = [
    { wch: 22 }, // folio
    { wch: 32 }, // nombre
    { wch: 30 }, // email
    { wch: 30 }, // certificacion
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

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="certificados.xlsx"`,
    },
  });
}
