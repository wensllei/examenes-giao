import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { previsualizarCertificados } from "@/lib/exam/certificados";
import { AccionBoton } from "@/components/accion-boton";
import { confirmarAprobacionMasiva } from "../actions";

const TIPO_LABELS: Record<string, string> = { R: "Regular", S: "Suficiencia" };

export default async function RevisarAprobacionPage({
  params,
  searchParams,
}: PageProps<"/admin/examenes/[id]/resultados/revisar">) {
  await requireAdmin();
  const { id } = await params;
  const examId = Number(id);
  const sp = await searchParams;

  const idsSesion = (Array.isArray(sp.sesion) ? sp.sesion : sp.sesion ? [sp.sesion] : [])
    .map(Number)
    .filter((n) => !Number.isNaN(n));

  const supabase = createAdminClient();
  const { data: examen } = await supabase
    .from("examenes")
    .select("id_exam, titulo, parent_cert, certificaciones(nombre)")
    .eq("id_exam", examId)
    .single();

  if (!examen) notFound();

  const filas =
    idsSesion.length > 0
      ? await previsualizarCertificados(supabase, { idCert: examen.parent_cert, idsSesion })
      : [];

  const queryIds = idsSesion.map((i) => `sesion=${i}`).join("&");

  return (
    <div>
      <Link
        href={`/admin/examenes/${examId}/resultados`}
        className="mb-4 inline-block text-xs font-medium text-slate-500 hover:text-slate-700"
      >
        ← Volver a resultados
      </Link>

      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {examen.certificaciones?.nombre}
      </p>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Revisar antes de aprobar — {examen.titulo}
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Los certificados se imprimen físicamente: revisa folios, nombres y
        correos antes de confirmar. Esta lista es la que se envía a diseño e
        imprenta.
      </p>

      {filas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            No hay participantes seleccionados para revisar.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600">
              {filas.length} certificado{filas.length === 1 ? "" : "s"} por emitir.
            </p>
            <div className="flex items-center gap-3">
              <a
                href={`/admin/examenes/${examId}/resultados/revisar/exportar?${queryIds}`}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Exportar a Excel
              </a>
              <AccionBoton
                action={confirmarAprobacionMasiva.bind(null, examId, idsSesion)}
                label="Confirmar aprobación y emitir certificados"
                pendingLabel="Emitiendo…"
                className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
                confirmMessage={`¿Confirmar la aprobación de ${filas.length} participante(s)? Esto emite/actualiza sus certificados de inmediato.`}
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Folio previsto</th>
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Tipo</th>
                  <th className="px-4 py-3 font-medium">Proceso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filas.map((f) => (
                  <tr key={f.idSesion}>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">
                      {f.folioPrevisto}
                    </td>
                    <td className="px-4 py-3 text-slate-900">{f.nombre}</td>
                    <td className="px-4 py-3 text-slate-600">{f.email}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {TIPO_LABELS[f.tipoEstudiante] ?? f.tipoEstudiante}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          f.proceso === "nueva"
                            ? "bg-sky-50 text-sky-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {f.proceso === "nueva" ? "Nueva certificación" : "Recertificación"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
