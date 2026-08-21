import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import {
  generarCredenciales,
  reenviarCredenciales,
  crearNuevoIntento,
  eliminarParticipante,
  notificarTodosPendientes,
} from "./actions";
import { AccionBoton } from "@/components/accion-boton";
import { ScrollReveal } from "@/components/scroll-reveal";

const ESTADO_PAGO_LABELS: Record<string, string> = {
  pagado: "Pagado",
  pendiente: "Pendiente",
  cortesia: "Cortesía",
  fallido: "Fallido",
};

function formatoFecha(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  });
}

const ESTADO_PAGO_STYLES: Record<string, string> = {
  pagado: "bg-emerald-50 text-emerald-700",
  pendiente: "bg-amber-50 text-amber-700",
  cortesia: "bg-sky-50 text-sky-700",
  fallido: "bg-red-50 text-red-700",
};

export default async function ParticipantesPage({
  params,
}: PageProps<"/admin/examenes/[id]/participantes">) {
  await requireAdmin();
  const { id } = await params;
  const examId = Number(id);

  const supabase = createAdminClient();
  const { data: examen } = await supabase
    .from("examenes")
    .select("id_exam, titulo, certificaciones(nombre)")
    .eq("id_exam", examId)
    .single();

  if (!examen) notFound();

  const { data: participantes } = await supabase
    .from("participantes")
    .select(
      "*, exam_sesiones(id_sesion, password_exam, completado, puntaje, aprobado, iniciado_en, email_enviado, email_enviado_en, email_visto_en, created_at)"
    )
    .eq("parent_exam", examId)
    .order("created_at", { ascending: false })
    .order("created_at", { ascending: false, foreignTable: "exam_sesiones" });

  const pendientesDeNotificar = (participantes ?? []).filter((p) => {
    const ultima = p.exam_sesiones?.[0];
    return ultima && !ultima.email_enviado;
  }).length;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {examen.certificaciones?.nombre}
      </p>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Participantes — {examen.titulo}
          </h1>
          <p className="text-sm text-slate-500">
            Alta manual, credenciales de acceso y estado de cada intento.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {pendientesDeNotificar > 0 && (
            <AccionBoton
              action={notificarTodosPendientes.bind(null, examId)}
              label={`Notificar a todos (${pendientesDeNotificar})`}
              pendingLabel="Notificando…"
              className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 transition hover:bg-amber-100"
            />
          )}
          <Link
            href={`/admin/examenes/${examId}/participantes/importar`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Importar desde Excel
          </Link>
          <Link
            href={`/admin/examenes/${examId}/participantes/nuevo`}
            className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
          >
            Nuevo participante
          </Link>
        </div>
      </div>

      {!participantes || participantes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay participantes registrados en este examen.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Participante</th>
                <th className="px-4 py-3 font-medium">Pago</th>
                <th className="px-4 py-3 font-medium">Credenciales / estado</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <ScrollReveal variant="tr" colSpan={4}>
              {participantes.map((p) => {
                const sesiones = p.exam_sesiones ?? [];
                const ultimaSesion = sesiones[0];
                const puedeEliminar = sesiones.every((s) => !s.iniciado_en);

                return (
                  <tr key={p.id_participante}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {p.nombre}
                      </div>
                      <div className="text-xs text-slate-400">{p.email}</div>
                      {sesiones.length > 1 && (
                        <div className="mt-0.5 text-xs text-slate-400">
                          {sesiones.length} intentos
                        </div>
                      )}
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
                        <AccionBoton
                          action={generarCredenciales.bind(null, p.id_participante)}
                          label="Generar credenciales"
                          pendingLabel="Generando…"
                          className="text-xs font-medium text-[#0d1b42] hover:underline"
                        />
                      ) : (
                        <div className="text-xs">
                          <div className="text-slate-600">
                            Usuario: <span className="font-mono">{p.email}</span>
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
                                    : ultimaSesion.aprobado === false
                                      ? "font-medium text-red-700"
                                      : "font-medium text-amber-700"
                                }
                              >
                                Completado
                                {ultimaSesion.puntaje != null &&
                                  ` — ${ultimaSesion.puntaje}%`}{" "}
                                (
                                {ultimaSesion.aprobado === true
                                  ? "aprobado"
                                  : ultimaSesion.aprobado === false
                                    ? "no aprobado"
                                    : "pendiente de calificar"}
                                )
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
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span
                              className={
                                ultimaSesion.email_enviado
                                  ? "text-emerald-600"
                                  : "text-slate-400"
                              }
                            >
                              {ultimaSesion.email_enviado
                                ? `✓ correo enviado${
                                    formatoFecha(ultimaSesion.email_enviado_en)
                                      ? ` (${formatoFecha(ultimaSesion.email_enviado_en)})`
                                      : ""
                                  }`
                                : "correo no enviado"}
                            </span>
                            {ultimaSesion.email_enviado && (
                              <span
                                className={
                                  ultimaSesion.email_visto_en
                                    ? "text-emerald-600"
                                    : "text-slate-400"
                                }
                                title="Detectado por un pixel de seguimiento — orientativo, no 100% infalible."
                              >
                                {ultimaSesion.email_visto_en
                                  ? `· visto ${formatoFecha(ultimaSesion.email_visto_en)}`
                                  : "· sin abrir aún"}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <AccionBoton
                              action={reenviarCredenciales.bind(
                                null,
                                ultimaSesion.id_sesion
                              )}
                              label="Reenviar"
                              pendingLabel="Enviando…"
                            />
                            <AccionBoton
                              action={crearNuevoIntento.bind(
                                null,
                                p.id_participante
                              )}
                              label="Nuevo intento"
                              pendingLabel="Creando…"
                            />
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-3 text-xs">
                        <Link
                          href={`/admin/examenes/${examId}/participantes/${p.id_participante}/editar`}
                          className="font-medium text-[#0d1b42] hover:underline"
                        >
                          Editar
                        </Link>
                        {puedeEliminar && (
                          <AccionBoton
                            action={eliminarParticipante.bind(
                              null,
                              p.id_participante,
                              examId
                            )}
                            label="Eliminar"
                            pendingLabel="Eliminando…"
                            className="font-medium text-red-600 hover:underline"
                            confirmMessage={`¿Eliminar a "${p.nombre}"? Si tenía credenciales generadas, se borran también (dejan de funcionar).`}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              </ScrollReveal>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
