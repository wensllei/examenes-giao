import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  estadoParticipante,
  ESTADO_PARTICIPANTE_LABELS,
} from "@/lib/exam/participantes-estado";

const TIPO_ESTUDIANTE_LABELS: Record<string, string> = { R: "Regular", S: "Suficiencia" };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const examId = Number(id);

  const supabase = createAdminClient();

  const { data: examen } = await supabase
    .from("examenes")
    .select("titulo")
    .eq("id_exam", examId)
    .single();

  const { data: participantes } = await supabase
    .from("participantes")
    .select(
      "nombre, email, stat_pag, tipo_estudiante, exam_sesiones(password_exam, completado, aprobado, puntaje, email_enviado, email_enviado_en, email_visto_en, created_at)"
    )
    .eq("parent_exam", examId)
    .order("created_at", { ascending: false })
    .order("created_at", { ascending: false, foreignTable: "exam_sesiones" });

  const filas = (participantes ?? []).map((p) => {
    const ultima = p.exam_sesiones?.[0];
    const estado = estadoParticipante(ultima);

    return {
      nombre: p.nombre,
      tipo: TIPO_ESTUDIANTE_LABELS[p.tipo_estudiante] ?? p.tipo_estudiante,
      usuario: p.email,
      contraseña: ultima?.password_exam ?? "",
      estatus: ESTADO_PARTICIPANTE_LABELS[estado],
      notificado: ultima?.email_enviado ? "Sí" : "No",
      fecha_notificacion: ultima?.email_enviado_en
        ? new Date(ultima.email_enviado_en).toLocaleString("es-MX", {
            timeZone: "America/Mexico_City",
          })
        : "",
      correo_visto: ultima?.email_visto_en
        ? new Date(ultima.email_visto_en).toLocaleString("es-MX", {
            timeZone: "America/Mexico_City",
          })
        : "",
      aprobado:
        ultima?.aprobado === true ? "Sí" : ultima?.aprobado === false ? "No" : "",
      puntaje: ultima?.puntaje ?? "",
    };
  });

  const hoja = XLSX.utils.json_to_sheet(filas);
  hoja["!cols"] = [
    { wch: 28 }, // nombre
    { wch: 12 }, // tipo
    { wch: 28 }, // usuario
    { wch: 14 }, // contraseña
    { wch: 12 }, // estatus
    { wch: 12 }, // notificado
    { wch: 20 }, // fecha_notificacion
    { wch: 20 }, // correo_visto
    { wch: 10 }, // aprobado
    { wch: 10 }, // puntaje
  ];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "participantes");

  const buffer = XLSX.write(libro, { type: "buffer", bookType: "xlsx" });
  const nombreArchivo = `participantes-${(examen?.titulo ?? "examen").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.xlsx`;

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombreArchivo}"`,
    },
  });
}
