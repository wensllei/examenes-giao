import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { PreguntaForm } from "../../pregunta-form";
import { updatePregunta } from "../../actions";

export default async function EditarPreguntaPage({
  params,
}: PageProps<"/admin/bancos/[id]/preguntas/[itemId]/editar">) {
  await requireAdmin();
  const { id, itemId } = await params;

  const supabase = createAdminClient();
  const { data: pregunta } = await supabase
    .from("banco_items")
    .select("*")
    .eq("id_item", Number(itemId))
    .single();

  if (!pregunta) notFound();

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Editar pregunta
      </h1>
      <PreguntaForm
        bancoId={Number(id)}
        pregunta={pregunta}
        action={updatePregunta}
      />
    </div>
  );
}
