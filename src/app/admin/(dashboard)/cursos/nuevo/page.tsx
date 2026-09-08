import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { CursoForm } from "../curso-form";
import { crearCurso } from "../actions";

export default async function NuevoCursoPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: plantillas } = await supabase
    .from("plantillas_diploma")
    .select("id_plantilla, nombre")
    .order("nombre", { ascending: true });

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Nuevo curso</h1>
      <p className="mb-6 text-sm text-slate-500">
        Después de crearlo, agregas participantes y generas sus diplomas.
      </p>
      <CursoForm plantillas={plantillas ?? []} action={crearCurso} />
    </div>
  );
}
