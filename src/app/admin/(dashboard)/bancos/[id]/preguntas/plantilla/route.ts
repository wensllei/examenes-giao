import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/supabase/require-admin";

export async function GET() {
  await requireAdmin();

  const datos = XLSX.utils.json_to_sheet([
    {
      tipo: "multiple",
      pregunta: "¿Cuál es la capital de México?",
      opcion_a: "Guadalajara",
      opcion_b: "Ciudad de México",
      opcion_c: "Monterrey",
      opcion_d: "Puebla",
      respuesta_correcta: "B",
    },
    {
      tipo: "verdadero_falso",
      pregunta: "El cielo es de color verde.",
      opcion_a: "",
      opcion_b: "",
      opcion_c: "",
      opcion_d: "",
      respuesta_correcta: "Falso",
    },
    {
      tipo: "texto_libre",
      pregunta: "Describe brevemente el proceso de auditoría interna.",
      opcion_a: "",
      opcion_b: "",
      opcion_c: "",
      opcion_d: "",
      respuesta_correcta: "",
    },
  ]);
  datos["!cols"] = [
    { wch: 16 },
    { wch: 50 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
  ];

  const instrucciones = XLSX.utils.aoa_to_sheet([
    ["Columna", "Qué va aquí"],
    ["tipo", "multiple | verdadero_falso | texto_libre"],
    ["pregunta", "El enunciado de la pregunta."],
    [
      "opcion_a / opcion_b",
      "Obligatorias solo si tipo = multiple. opcion_c y opcion_d son opcionales.",
    ],
    [
      "respuesta_correcta",
      "Si tipo=multiple: A, B, C o D. Si tipo=verdadero_falso: Verdadero o Falso. Si tipo=texto_libre: déjala vacía (se califica manualmente).",
    ],
    [],
    ["No borres la fila de encabezados (la primera fila de la hoja 'preguntas')."],
    ["Puedes borrar las filas de ejemplo antes de cargar tus preguntas reales."],
  ]);
  instrucciones["!cols"] = [{ wch: 22 }, { wch: 80 }];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, datos, "preguntas");
  XLSX.utils.book_append_sheet(libro, instrucciones, "instrucciones");

  const buffer = XLSX.write(libro, { type: "buffer", bookType: "xlsx" });

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="plantilla-preguntas.xlsx"',
    },
  });
}
