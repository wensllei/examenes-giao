import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { CursoForm } from "../../curso-form";
import { actualizarCurso } from "../../actions";

export default async function EditarCursoPage({
  params,
}: PageProps<"/admin/cursos/[id]/editar">) {
  await requireAdmin();
  const { id } = await params;
  const idCurso = Number(id);

  const supabase = createAdminClient();
  const [{ data: curso }, { data: plantillas }] = await Promise.all([
    supabase.from("cursos").select("*").eq("id_curso", idCurso).single(),
    supabase
      .from("plantillas_diploma")
      .select("id_plantilla, nombre")
      .order("nombre", { ascending: true }),
  ]);

  if (!curso) notFound();

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Editar curso — {curso.titulo}
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Cambiar la plantilla no afecta a los diplomas ya generados
        anteriormente (se regeneran con la nueva la próxima vez que se
        emitan).
      </p>
      <CursoForm
        curso={curso}
        plantillas={plantillas ?? []}
        action={actualizarCurso.bind(null, idCurso)}
      />
    </div>
  );
}
