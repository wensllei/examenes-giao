import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { EncuestaForm } from "../../encuesta-form";
import { updateEncuesta } from "../../actions";

export default async function EditarEncuestaPage({
  params,
}: PageProps<"/admin/encuestas/[id]/editar">) {
  await requireAdmin();
  const { id } = await params;
  const idEncuesta = Number(id);

  const supabase = createAdminClient();
  const { data: encuesta } = await supabase
    .from("encuestas")
    .select("*")
    .eq("id_encuesta", idEncuesta)
    .single();

  if (!encuesta) notFound();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-slate-900">Editar encuesta</h1>
      <EncuestaForm encuesta={encuesta} action={updateEncuesta} />
    </div>
  );
}
