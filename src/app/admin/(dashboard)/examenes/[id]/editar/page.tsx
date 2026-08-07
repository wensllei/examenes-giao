import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { ExamenForm } from "../../examen-form";
import { updateExamen } from "../../actions";
import { ModoPruebaPanel } from "../../modo-prueba-panel";

export default async function EditarExamenPage({
  params,
}: PageProps<"/admin/examenes/[id]/editar">) {
  await requireAdmin();
  const { id } = await params;
  const idExam = Number(id);

  const supabase = createAdminClient();
  const [
    { data: examen },
    { data: certificaciones },
    { data: bancosData },
    { count: textoLibreCount },
  ] = await Promise.all([
    supabase.from("examenes").select("*").eq("id_exam", idExam).single(),
    supabase
      .from("certificaciones")
      .select("id_cert, nombre")
      .order("nombre", { ascending: true }),
    // Todos los bancos (no solo activos): si el examen ya tiene asignado uno
    // que después se desactivó, debe seguir apareciendo seleccionado.
    supabase
      .from("bancos_preguntas")
      .select("id_banco, nombre, banco_items(id_item, activo)")
      .order("nombre", { ascending: true }),
    supabase
      .from("exam_items")
      .select("banco_items!inner(tipo)", { count: "exact", head: true })
      .eq("parent_exam", idExam)
      .eq("banco_items.tipo", "texto_libre"),
  ]);

  if (!examen) notFound();

  const bancos = (bancosData ?? []).map((b) => ({
    id_banco: b.id_banco,
    nombre: b.nombre,
    preguntasActivas: (b.banco_items ?? []).filter((it) => it.activo).length,
  }));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-slate-900">Editar examen</h1>

      <ModoPruebaPanel
        examId={examen.id_exam}
        modoPrueba={examen.modo_prueba}
        tokenPrueba={examen.token_prueba}
      />

      <ExamenForm
        examen={examen}
        certificaciones={certificaciones ?? []}
        bancos={bancos}
        poolTieneTextoLibre={(textoLibreCount ?? 0) > 0}
        action={updateExamen}
      />
    </div>
  );
}
