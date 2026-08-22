import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { CertificadoForm } from "./certificado-form";
import { actualizarCertificado } from "../../actions";

/** Solo se acepta como "volver" una ruta interna del propio admin de
 * certificados — así no se puede usar ?volver= para mandar a alguien fuera
 * del sistema (open redirect). Sin match válido, cae al listado global. */
function volverSeguro(valor: string | undefined): string {
  if (valor && /^\/admin\/certifica(dos|ciones\/\d+\/certificados)$/.test(valor)) {
    return valor;
  }
  return "/admin/certificados";
}

export default async function EditarCertificadoPage({
  params,
  searchParams,
}: PageProps<"/admin/certificados/[id]/editar">) {
  await requireAdmin();
  const { id } = await params;
  const { volver } = await searchParams;
  const idCertificado = Number(id);
  const volverHref = volverSeguro(Array.isArray(volver) ? volver[0] : volver);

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
        volverHref={volverHref}
        action={actualizarCertificado.bind(null, idCertificado, volverHref)}
      />
    </div>
  );
}
