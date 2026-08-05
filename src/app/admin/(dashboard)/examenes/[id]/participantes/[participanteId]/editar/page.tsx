import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { ParticipanteForm } from "../../participante-form";
import { updateParticipante } from "../../actions";

export default async function EditarParticipantePage({
  params,
}: PageProps<"/admin/examenes/[id]/participantes/[participanteId]/editar">) {
  await requireAdmin();
  const { id, participanteId } = await params;
  const examId = Number(id);

  const supabase = createAdminClient();
  const { data: participante } = await supabase
    .from("participantes")
    .select("*")
    .eq("id_participante", Number(participanteId))
    .eq("parent_exam", examId)
    .single();

  if (!participante) notFound();

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Editar participante
      </h1>
      <ParticipanteForm
        examId={examId}
        participante={participante}
        action={updateParticipante}
      />
    </div>
  );
}
