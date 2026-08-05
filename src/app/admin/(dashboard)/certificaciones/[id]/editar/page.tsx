import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { CertificacionForm } from "../../certificacion-form";
import { updateCertificacion } from "../../actions";

export default async function EditarCertificacionPage({
  params,
}: PageProps<"/admin/certificaciones/[id]/editar">) {
  await requireAdmin();
  const { id } = await params;

  const supabase = createAdminClient();
  const { data: certificacion } = await supabase
    .from("certificaciones")
    .select("*")
    .eq("id_cert", Number(id))
    .single();

  if (!certificacion) notFound();

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Editar certificación
      </h1>
      <CertificacionForm
        certificacion={certificacion}
        action={updateCertificacion}
      />
    </div>
  );
}
