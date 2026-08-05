import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { ParticipanteForm } from "../../participante-form";
import { updateParticipante } from "../../actions";

export default async function EditarParticipantePage({
  params,
}: PageProps<"/admin/participantes/[id]/editar">) {
  await requireAdmin();
  const { id } = await params;

  const supabase = createAdminClient();
  const [{ data: participante }, { data: examenes }] = await Promise.all([
    supabase
      .from("participantes")
      .select("*")
      .eq("id_participante", Number(id))
      .single(),
    supabase
      .from("examenes")
      .select("id_exam, titulo, certificaciones(nombre)")
      .order("titulo", { ascending: true }),
  ]);

  if (!participante) notFound();

  const opciones = (examenes ?? []).map((e) => ({
    id_exam: e.id_exam,
    titulo: e.titulo,
    certNombre: e.certificaciones?.nombre ?? null,
  }));

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Editar participante
      </h1>
      <ParticipanteForm
        participante={participante}
        examenes={opciones}
        action={updateParticipante}
      />
    </div>
  );
}
