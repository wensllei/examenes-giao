import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { generarCredenciales, eliminarParticipante } from "./actions";

const ESTADO_PAGO_LABELS: Record<string, string> = {
  pagado: "Pagado",
  pendiente: "Pendiente",
  cortesia: "Cortesía",
  fallido: "Fallido",
};

const ESTADO_PAGO_STYLES: Record<string, string> = {
  pagado: "bg-emerald-50 text-emerald-700",
  pendiente: "bg-amber-50 text-amber-700",
  cortesia: "bg-sky-50 text-sky-700",
  fallido: "bg-red-50 text-red-700",
};

export default async function ParticipantesPage({
  searchParams,
}: PageProps<"/admin/participantes">) {
  await requireAdmin();
  const { examen: examenFiltro } = await searchParams;

  const supabase = createAdminClient();

  const { data: examenes } = await supabase
    .from("examenes")
    .select("id_exam, titulo")
    .order("titulo", { ascending: true });

  let query = supabase
    .from("participantes")
    .select(
      "*, examenes(titulo), exam_sesiones(id_sesion, password_exam, completado, puntaje, aprobado, iniciado_en, email_enviado, created_at)"
    )
    .order("created_at", { ascending: false })
    .order("created_at", { ascending: false, foreignTable: "exam_sesiones" });

  if (examenFiltro) {
    query = query.eq("parent_exam", Number(examenFiltro));
  }

  const { data: participantes } = await query;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Participantes
          </h1>
          <p className="text-sm text-slate-500">
            Alta manual, credenciales de acceso y estado de cada intento.
          </p>
        </div>
        <Link
          href="/admin/participantes/nuevo"
          className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
        >
          Nuevo participante
        </Link>
      </div>

      {examenes && examenes.length > 0 && (
        <form className="mb-4 flex items-center gap-2" method="get">
          <label htmlFor="examen" className="text-xs font-medium text-slate-500">
            Filtrar por examen:
          </label>
          <select
            id="examen"
            name="examen"
            defaultValue={examenFiltro ?? ""}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 outline-none"
          >
            <option value="">Todos</option>
            {examenes.map((e) => (
              <option key={e.id_exam} value={e.id_exam}>
                {e.titulo}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Filtrar
          </button>
        </form>
      )}

      {!participantes || participantes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay participantes registrados.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Participante</th>
                <th className="px-4 py-3 font-medium">Examen</th>
                <th className="px-4 py-3 font-medium">Pago</th>
                <th className="px-4 py-3 font-medium">Credenciales / estado</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {participantes.map((p) => {
                const sesiones = p.exam_sesiones ?? [];
                const ultimaSesion = sesiones[0];
                const puedeEliminar = sesiones.length === 0;

                return (
                  <tr key={p.id_participante}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {p.nombre}
                      </div>
                      <div className="text-xs text-slate-400">{p.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {p.examenes?.titulo ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          ESTADO_PAGO_STYLES[p.stat_pag] ??
                          "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {ESTADO_PAGO_LABELS[p.stat_pag] ?? p.stat_pag}
                      </span>
                      {p.monto != null && (
                        <div className="mt-1 text-xs text-slate-400">
                          ${Number(p.monto).toLocaleString("es-MX")}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {!ultimaSesion ? (
                        <form action={generarCredenciales.bind(null, p.id_participante)}>
                          <button
                            type="submit"
                            className="text-xs font-medium text-[#0d1b42] hover:underline"
                          >
                            Generar credenciales
                          </button>
                        </form>
                      ) : (
                        <div className="text-xs">
                          <div className="text-slate-600">
                            Usuario:{" "}
                            <span className="font-mono">{p.email}</span>
                          </div>
                          <div className="text-slate-600">
                            Contraseña:{" "}
                            <span className="font-mono font-semibold">
                              {ultimaSesion.password_exam}
                            </span>
                          </div>
                          <div className="mt-1">
                            {ultimaSesion.completado ? (
                              <span
                                className={
                                  ultimaSesion.aprobado
                                    ? "font-medium text-emerald-700"
                                    : "font-medium text-red-700"
                                }
                              >
                                Completado — {ultimaSesion.puntaje ?? "?"}%{" "}
                                ({ultimaSesion.aprobado ? "aprobado" : "no aprobado"})
                              </span>
                            ) : ultimaSesion.iniciado_en ? (
                              <span className="font-medium text-amber-700">
                                En progreso
                              </span>
                            ) : (
                              <span className="font-medium text-slate-500">
                                Sin iniciar
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <span
                              className={
                                ultimaSesion.email_enviado
                                  ? "text-emerald-600"
                                  : "text-slate-400"
                              }
                            >
                              {ultimaSesion.email_enviado
                                ? "✓ correo enviado"
                                : "correo no enviado"}
                            </span>
                            <form
                              action={generarCredenciales.bind(
                                null,
                                p.id_participante
                              )}
                            >
                              <button
                                type="submit"
                                className="font-medium text-[#0d1b42] hover:underline"
                              >
                                Reenviar
                              </button>
                            </form>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-3 text-xs">
                        <Link
                          href={`/admin/participantes/${p.id_participante}/editar`}
                          className="font-medium text-[#0d1b42] hover:underline"
                        >
                          Editar
                        </Link>
                        {puedeEliminar && (
                          <form
                            action={eliminarParticipante.bind(
                              null,
                              p.id_participante
                            )}
                          >
                            <button
                              type="submit"
                              className="font-medium text-red-600 hover:underline"
                            >
                              Eliminar
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
