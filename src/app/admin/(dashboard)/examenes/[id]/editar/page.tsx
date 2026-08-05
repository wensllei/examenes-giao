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

  const supabase = createAdminClient();
  const idExam = Number(id);
  const [{ data: examen }, { data: certificaciones }, { count: textoLibreCount }] =
    await Promise.all([
      supabase.from("examenes").select("*").eq("id_exam", idExam).single(),
      supabase
        .from("certificaciones")
        .select("id_cert, nombre")
        .order("nombre", { ascending: true }),
      supabase
        .from("exam_items")
        .select("banco_items!inner(tipo)", { count: "exact", head: true })
        .eq("parent_exam", idExam)
        .eq("banco_items.tipo", "texto_libre"),
    ]);

  if (!examen) notFound();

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
        poolTieneTextoLibre={(textoLibreCount ?? 0) > 0}
        action={updateExamen}
      />
    </div>
  );
}
