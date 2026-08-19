import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { PreguntaForm } from "../pregunta-form";
import { crearPregunta } from "../actions";

export default async function NuevaPreguntaEncuestaPage({
  params,
}: PageProps<"/admin/encuestas/[id]/preguntas/nueva">) {
  await requireAdmin();
  const { id } = await params;
  const encuestaId = Number(id);

  const supabase = createAdminClient();
  const { data: encuesta } = await supabase
    .from("encuestas")
    .select("id_encuesta, titulo")
    .eq("id_encuesta", encuestaId)
    .single();

  if (!encuesta) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {encuesta.titulo}
        </p>
        <h1 className="text-xl font-semibold text-slate-900">Nueva pregunta</h1>
      </div>
      <PreguntaForm
        encuestaId={encuestaId}
        action={crearPregunta.bind(null, encuestaId)}
      />
    </div>
  );
}
