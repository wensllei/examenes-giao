import { requireAdmin } from "@/lib/supabase/require-admin";
import { AgregarParticipanteCursoForm } from "./agregar-participante-form";

export default async function NuevoParticipanteCursoPage({
  params,
}: PageProps<"/admin/cursos/[id]/nuevo-participante">) {
  await requireAdmin();
  const { id } = await params;

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Agregar participante
      </h1>
      <AgregarParticipanteCursoForm idCurso={Number(id)} />
    </div>
  );
}
