import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const TIPO_LABELS: Record<string, string> = {
  multiple: "Opción múltiple",
  verdadero_falso: "Verdadero / Falso",
  texto_libre: "Texto libre",
};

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

  const { data: sesiones } = await supabase
    .from("exam_sesiones")
    .select(
      "id_sesion, email_cli, completado, puntaje, aprobado, created_at, participantes(nombre), exam_respuestas(respuesta, es_correcta, banco_items(pregunta, tipo, respuesta_correcta))"
    )
    .eq("parent_exam", examId)
    .order("created_at", { ascending: true });

  const filas: Record<string, string | number>[] = [];

  for (const s of sesiones ?? []) {
    const respuestas = s.exam_respuestas ?? [];

    if (respuestas.length === 0) {
      filas.push({
        participante: s.participantes?.nombre ?? "",
        email: s.email_cli,
        intento: new Date(s.created_at).toLocaleString("es-MX", {
          timeZone: "America/Mexico_City",
        }),
        estado: s.completado ? "Completado" : "Sin completar",
        pregunta: "",
        tipo: "",
        respuesta: "(sin respuestas)",
        respuesta_correcta: "",
        correcta: "",
        puntaje_sesion: s.puntaje ?? "",
        aprobado: s.aprobado === true ? "Sí" : s.aprobado === false ? "No" : "Pendiente",
      });
      continue;
    }

    for (const r of respuestas) {
      const item = r.banco_items;
      filas.push({
        participante: s.participantes?.nombre ?? "",
        email: s.email_cli,
        intento: new Date(s.created_at).toLocaleString("es-MX", {
          timeZone: "America/Mexico_City",
        }),
        estado: s.completado ? "Completado" : "Sin completar",
        pregunta: item?.pregunta ?? "",
        tipo: item ? (TIPO_LABELS[item.tipo] ?? item.tipo) : "",
        respuesta: r.respuesta ?? "",
        respuesta_correcta: item?.respuesta_correcta ?? "",
        correcta:
          r.es_correcta === true ? "Sí" : r.es_correcta === false ? "No" : "Pendiente",
        puntaje_sesion: s.puntaje ?? "",
        aprobado: s.aprobado === true ? "Sí" : s.aprobado === false ? "No" : "Pendiente",
      });
    }
  }

  const hoja = XLSX.utils.json_to_sheet(filas);
  hoja["!cols"] = [
    { wch: 25 }, // participante
    { wch: 28 }, // email
    { wch: 18 }, // intento
    { wch: 14 }, // estado
    { wch: 50 }, // pregunta
    { wch: 16 }, // tipo
    { wch: 40 }, // respuesta
    { wch: 20 }, // respuesta_correcta
    { wch: 10 }, // correcta
    { wch: 14 }, // puntaje_sesion
    { wch: 10 }, // aprobado
  ];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "respuestas");

  const buffer = XLSX.write(libro, { type: "buffer", bookType: "xlsx" });
  const nombreArchivo = `resultados-${(examen?.titulo ?? "examen").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.xlsx`;

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombreArchivo}"`,
    },
  });
}
