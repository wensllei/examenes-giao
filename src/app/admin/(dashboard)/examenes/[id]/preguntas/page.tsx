import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { setPoolPreguntas } from "./actions";
import { PreguntasChecklist } from "./preguntas-checklist";

export default async function AsignarPreguntasPage({
  params,
}: PageProps<"/admin/examenes/[id]/preguntas">) {
  await requireAdmin();
  const { id } = await params;
  const examId = Number(id);

  const supabase = createAdminClient();

  const { data: examen } = await supabase
    .from("examenes")
    .select("*, certificaciones(nombre), bancos_preguntas(id_banco, nombre)")
    .eq("id_exam", examId)
    .single();

  if (!examen) notFound();

  const [{ data: preguntas }, { data: poolActual }] = await Promise.all([
    supabase
      .from("banco_items")
      .select("id_item, pregunta, tipo, activo")
      .eq("parent_banco", examen.parent_banco)
      .order("created_at", { ascending: true }),
    supabase
      .from("exam_items")
      .select("parent_item")
      .eq("parent_exam", examId),
  ]);

  const seleccionadas = new Set(
    (poolActual ?? []).map((row) => row.parent_item)
  );

  const grupos = [
    {
      id_banco: examen.parent_banco,
      nombre: examen.bancos_preguntas?.nombre ?? "Banco de preguntas",
      preguntas: (preguntas ?? []).filter((p) => p.activo),
    },
  ];

  const totalDisponibles = grupos[0].preguntas.length;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {examen.certificaciones?.nombre}
      </p>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Asignar preguntas — {examen.titulo}
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Selecciona qué preguntas del banco{" "}
        <strong>{examen.bancos_preguntas?.nombre}</strong> entran al pool del
        examen. Al iniciar, cada participante recibe{" "}
        <strong>{examen.num_preguntas}</strong> preguntas sorteadas al azar de
        este pool ({totalDisponibles} disponibles en total).
      </p>

      {totalDisponibles === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Este banco todavía no tiene preguntas activas.{" "}
            <Link
              href={`/admin/bancos/${examen.parent_banco}/preguntas/nueva`}
              className="text-[#0d1b42] underline"
            >
              Agrega una
            </Link>
            .
          </p>
        </div>
      ) : (
        <PreguntasChecklist
          grupos={grupos}
          seleccionadas={seleccionadas}
          autoCalificacion={examen.auto_calificacion}
          action={setPoolPreguntas.bind(null, examId)}
        />
      )}
    </div>
  );
}
