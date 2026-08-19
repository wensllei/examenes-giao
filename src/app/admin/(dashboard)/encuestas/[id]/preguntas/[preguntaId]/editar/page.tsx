import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { PreguntaForm } from "../../pregunta-form";
import { actualizarPregunta } from "../../actions";

export default async function EditarPreguntaEncuestaPage({
  params,
}: PageProps<"/admin/encuestas/[id]/preguntas/[preguntaId]/editar">) {
  await requireAdmin();
  const { id, preguntaId } = await params;
  const encuestaId = Number(id);
  const idPregunta = Number(preguntaId);

  const supabase = createAdminClient();
  const [{ data: encuesta }, { data: pregunta }] = await Promise.all([
    supabase.from("encuestas").select("id_encuesta, titulo").eq("id_encuesta", encuestaId).single(),
    supabase.from("encuesta_preguntas").select("*").eq("id_pregunta", idPregunta).single(),
  ]);

  if (!encuesta || !pregunta) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {encuesta.titulo}
        </p>
        <h1 className="text-xl font-semibold text-slate-900">Editar pregunta</h1>
      </div>
      <PreguntaForm
        encuestaId={encuestaId}
        pregunta={pregunta}
        action={actualizarPregunta.bind(null, encuestaId, idPregunta)}
      />
    </div>
  );
}
