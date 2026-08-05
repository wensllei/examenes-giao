import { requireAdmin } from "@/lib/supabase/require-admin";
import { PreguntaForm } from "../pregunta-form";
import { createPregunta } from "../actions";

export default async function NuevaPreguntaPage({
  params,
}: PageProps<"/admin/bancos/[id]/preguntas/nueva">) {
  await requireAdmin();
  const { id } = await params;

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Nueva pregunta
      </h1>
      <PreguntaForm bancoId={Number(id)} action={createPregunta} />
    </div>
  );
}
