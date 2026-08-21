import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { ScrollReveal } from "@/components/scroll-reveal";
import { toggleActivoExamen, eliminarExamen } from "./actions";

function formatFecha(iso: string) {
  return new Date(iso).toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  });
}

export default async function ExamenesPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: examenes } = await supabase
    .from("examenes")
    .select("*, certificaciones(nombre), exam_items(count)")
    .order("fecha_inicio", { ascending: false });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Exámenes</h1>
          <p className="text-sm text-slate-500">
            Configuración, ventana de disponibilidad y pool de preguntas de
            cada examen.
          </p>
        </div>
        <Link
          href="/admin/examenes/nuevo"
          className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
        >
          Nuevo examen
        </Link>
      </div>

      {!examenes || examenes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay exámenes configurados.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <ScrollReveal>
          {examenes.map((exam) => {
            const poolSize = exam.exam_items?.[0]?.count ?? 0;
            const poolInsuficiente = poolSize < exam.num_preguntas;

            return (
              <div
                key={exam.id_exam}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      {exam.certificaciones?.nombre}
                    </p>
                    <h2 className="font-semibold text-slate-900">
                      {exam.titulo}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatFecha(exam.fecha_inicio)} —{" "}
                      {formatFecha(exam.fecha_fin)}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                        {exam.num_preguntas} preguntas · {exam.tiempo_total_min} min ·
                        aprobar con {exam.puntaje_min}%
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium ${
                          exam.activo
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {exam.activo ? "Activo" : "Inactivo"}
                      </span>
                      {exam.modo_prueba && (
                        <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                          Modo prueba
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium ${
                          poolInsuficiente
                            ? "bg-red-50 text-red-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        Pool: {poolSize} pregunta{poolSize === 1 ? "" : "s"}
                        {poolInsuficiente ? " (insuficiente)" : ""}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2 text-xs">
                    <Link
                      href={`/admin/examenes/${exam.id_exam}/participantes`}
                      className="font-medium text-[#0d1b42] hover:underline"
                    >
                      Participantes
                    </Link>
                    <Link
                      href={`/admin/examenes/${exam.id_exam}/resultados`}
                      className="font-medium text-[#0d1b42] hover:underline"
                    >
                      Resultados
                    </Link>
                    <Link
                      href={`/admin/examenes/${exam.id_exam}/preguntas`}
                      className="font-medium text-[#0d1b42] hover:underline"
                    >
                      Asignar preguntas
                    </Link>
                    <Link
                      href={`/admin/examenes/${exam.id_exam}/editar`}
                      className="font-medium text-[#0d1b42] hover:underline"
                    >
                      Editar
                    </Link>
                    <AccionBoton
                      action={toggleActivoExamen.bind(
                        null,
                        exam.id_exam,
                        !exam.activo
                      )}
                      label={exam.activo ? "Desactivar" : "Activar"}
                      pendingLabel="…"
                      className="font-medium text-slate-500 hover:text-slate-700"
                      silencioso
                    />
                    <AccionBoton
                      action={eliminarExamen.bind(null, exam.id_exam)}
                      label="Eliminar"
                      pendingLabel="…"
                      className="font-medium text-red-600 hover:underline"
                      confirmMessage={`¿Eliminar el examen "${exam.titulo}"? Solo se puede si ningún participante lo ha presentado todavía.`}
                      silencioso
                    />
                  </div>
                </div>
              </div>
            );
          })}
          </ScrollReveal>
        </div>
      )}
    </div>
  );
}
