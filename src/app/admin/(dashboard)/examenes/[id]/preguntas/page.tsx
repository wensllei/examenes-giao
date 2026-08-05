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
    .select("*, certificaciones(nombre)")
    .eq("id_exam", examId)
    .single();

  if (!examen) notFound();

  const [{ data: bancos }, { data: poolActual }] = await Promise.all([
    supabase
      .from("bancos_preguntas")
      .select("id_banco, nombre, banco_items(id_item, pregunta, tipo, activo)")
      .eq("parent_cert", examen.parent_cert)
      .order("nombre", { ascending: true }),
    supabase
      .from("exam_items")
      .select("parent_item")
      .eq("parent_exam", examId),
  ]);

  const seleccionadas = new Set(
    (poolActual ?? []).map((row) => row.parent_item)
  );

  const grupos = (bancos ?? []).map((banco) => ({
    id_banco: banco.id_banco,
    nombre: banco.nombre,
    preguntas: (banco.banco_items ?? []).filter((p) => p.activo),
  }));

  const totalDisponibles = grupos.reduce((acc, g) => acc + g.preguntas.length, 0);

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {examen.certificaciones?.nombre}
      </p>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Asignar preguntas — {examen.titulo}
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Selecciona qué preguntas de los bancos de esta certificación entran al
        pool del examen. Al iniciar, cada participante recibe{" "}
        <strong>{examen.num_preguntas}</strong> preguntas sorteadas al azar de
        este pool ({totalDisponibles} disponibles en total).
      </p>

      {grupos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Esta certificación todavía no tiene bancos de preguntas.{" "}
            <Link href="/admin/bancos/nuevo" className="text-[#0d1b42] underline">
              Crea uno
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
