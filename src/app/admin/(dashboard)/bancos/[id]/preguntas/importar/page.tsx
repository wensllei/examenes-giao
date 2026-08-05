import { requireAdmin } from "@/lib/supabase/require-admin";
import { ImportForm } from "./import-form";

export default async function ImportarPreguntasPage({
  params,
}: PageProps<"/admin/bancos/[id]/preguntas/importar">) {
  await requireAdmin();
  const { id } = await params;

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Importar preguntas desde Excel
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Ideal para cargar 150-200 preguntas de un banco existente. Las filas
        con error no se importan — corrígelas en el Excel y vuelve a subir.
        ⚠️ No hay detección de duplicados: si subes el mismo archivo dos
        veces, las preguntas válidas se crean dos veces. Si algunas filas
        fallaron, quita del Excel las que ya se importaron bien antes de
        volver a subirlo.
      </p>
      <ImportForm bancoId={Number(id)} />
    </div>
  );
}
