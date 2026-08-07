import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { obtenerFilasCertificados } from "@/lib/exam/certificados";
import { CertificadosTable } from "@/app/admin/(dashboard)/certificados/certificados-table";

export default async function CertificadosDeCertificacionPage({
  params,
}: PageProps<"/admin/certificaciones/[id]/certificados">) {
  await requireAdmin();
  const { id } = await params;
  const idCert = Number(id);

  const supabase = createAdminClient();
  const { data: certificacion } = await supabase
    .from("certificaciones")
    .select("id_cert, nombre, prefijo")
    .eq("id_cert", idCert)
    .single();

  if (!certificacion) notFound();

  const filas = await obtenerFilasCertificados(supabase, { idCert });

  return (
    <div>
      <Link
        href="/admin/certificaciones"
        className="mb-4 inline-block text-xs font-medium text-slate-500 hover:text-slate-700"
      >
        ← Volver a certificaciones
      </Link>

      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            {certificacion.prefijo}
          </p>
          <h1 className="mb-1 text-xl font-semibold text-slate-900">
            Certificados — {certificacion.nombre}
          </h1>
          <p className="text-sm text-slate-500">
            Participantes certificados bajo esta certificación. {filas.length}{" "}
            en total.
          </p>
        </div>
        {filas.length > 0 && (
          <a
            href={`/admin/certificaciones/${idCert}/certificados/exportar`}
            className="shrink-0 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Exportar a Excel
          </a>
        )}
      </div>

      {filas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no se ha emitido ningún certificado para esta certificación.
          </p>
        </div>
      ) : (
        <CertificadosTable filas={filas} mostrarCertificacion={false} />
      )}
    </div>
  );
}
