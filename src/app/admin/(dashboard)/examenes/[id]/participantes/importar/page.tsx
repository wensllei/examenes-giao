import { requireAdmin } from "@/lib/supabase/require-admin";
import { ImportForm } from "./import-form";

export default async function ImportarParticipantesPage({
  params,
}: PageProps<"/admin/examenes/[id]/participantes/importar">) {
  await requireAdmin();
  const { id } = await params;

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Importar participantes desde Excel
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Solo nombre y correo — se importan con tipo &quot;Suficiencia&quot; y
        estado &quot;Pagado&quot; por defecto, editables después. Sin
        detección de duplicados: no subas el mismo archivo dos veces.
      </p>
      <ImportForm examId={Number(id)} />
    </div>
  );
}
