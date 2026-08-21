import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { CertificadoForm } from "./certificado-form";
import { actualizarCertificado } from "../../actions";

export default async function EditarCertificadoPage({
  params,
}: PageProps<"/admin/certificados/[id]/editar">) {
  await requireAdmin();
  const { id } = await params;
  const idCertificado = Number(id);

  const supabase = createAdminClient();
  const [{ data: certificado }, { data: certificaciones }] = await Promise.all([
    supabase.from("certificados").select("*").eq("id_certificado", idCertificado).single(),
    supabase.from("certificaciones").select("id_cert, nombre").order("nombre", { ascending: true }),
  ]);

  if (!certificado) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {certificado.prefijo}-{certificado.numero_serie}
        </p>
        <h1 className="text-xl font-semibold text-slate-900">Editar certificado</h1>
      </div>
      <CertificadoForm
        certificado={certificado}
        certificaciones={certificaciones ?? []}
        action={actualizarCertificado.bind(null, idCertificado)}
      />
    </div>
  );
}
