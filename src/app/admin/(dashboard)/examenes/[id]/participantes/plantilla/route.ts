import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/supabase/require-admin";

export async function GET() {
  await requireAdmin();

  const datos = XLSX.utils.json_to_sheet([
    { nombre: "Juan Pérez López", email: "juan.perez@example.com" },
    { nombre: "María García Ruiz", email: "maria.garcia@example.com" },
  ]);
  datos["!cols"] = [{ wch: 30 }, { wch: 30 }];

  const instrucciones = XLSX.utils.aoa_to_sheet([
    ["Columna", "Qué va aquí"],
    ["nombre", "Nombre completo del participante."],
    ["email", "Correo electrónico — ahí le llegarán las credenciales."],
    [],
    ["Todos se importan con tipo 'Suficiencia' y estado de pago 'Pagado' por"],
    ["defecto — puedes editar cada uno después de importar."],
    ["No borres la fila de encabezados de la hoja 'participantes'."],
  ]);
  instrucciones["!cols"] = [{ wch: 20 }, { wch: 70 }];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, datos, "participantes");
  XLSX.utils.book_append_sheet(libro, instrucciones, "instrucciones");

  const buffer = XLSX.write(libro, { type: "buffer", bookType: "xlsx" });

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="plantilla-participantes.xlsx"',
    },
  });
}
