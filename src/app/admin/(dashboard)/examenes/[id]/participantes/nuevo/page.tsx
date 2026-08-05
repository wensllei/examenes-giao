import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { ParticipanteForm } from "../participante-form";
import { createParticipante } from "../actions";

export default async function NuevoParticipantePage({
  params,
}: PageProps<"/admin/examenes/[id]/participantes/nuevo">) {
  await requireAdmin();
  const { id } = await params;
  const examId = Number(id);

  const supabase = createAdminClient();
  const { data: examen } = await supabase
    .from("examenes")
    .select("id_exam, titulo")
    .eq("id_exam", examId)
    .single();

  if (!examen) notFound();

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Nuevo participante
      </h1>
      <p className="mb-6 text-sm text-slate-500">{examen.titulo}</p>
      <ParticipanteForm examId={examId} action={createParticipante} />
    </div>
  );
}
