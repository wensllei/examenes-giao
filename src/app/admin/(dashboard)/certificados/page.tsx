import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { obtenerFilasCertificados } from "@/lib/exam/certificados";
import { CertificadosTable } from "./certificados-table";

export default async function CertificadosPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const filas = await obtenerFilasCertificados(supabase);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mb-1 text-xl font-semibold text-slate-900">
            Certificados
          </h1>
          <p className="text-sm text-slate-500">
            Todos los certificados emitidos por el sistema, incluyendo el
            historial importado de GIAO. {filas.length} en total.
          </p>
        </div>
        {filas.length > 0 && (
          <a
            href="/admin/certificados/exportar"
            className="shrink-0 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Exportar a Excel
          </a>
        )}
      </div>

      {filas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no se ha emitido ningún certificado.
          </p>
        </div>
      ) : (
        <CertificadosTable filas={filas} />
      )}
    </div>
  );
}
