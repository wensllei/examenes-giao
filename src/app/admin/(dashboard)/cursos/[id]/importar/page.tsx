import { requireAdmin } from "@/lib/supabase/require-admin";
import { ImportFormCurso } from "./import-form";

export default async function ImportarParticipantesCursoPage({
  params,
}: PageProps<"/admin/cursos/[id]/importar">) {
  await requireAdmin();
  const { id } = await params;

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Importar participantes desde Excel
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Solo nombre y correo — puedes generar sus diplomas después,
        seleccionándolos en la lista.
      </p>
      <ImportFormCurso idCurso={Number(id)} />
    </div>
  );
}
