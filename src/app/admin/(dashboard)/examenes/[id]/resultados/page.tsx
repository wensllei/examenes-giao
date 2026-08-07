import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { notificarAprobados } from "./actions";
import { ResultadosAgrupados } from "./resultados-agrupados";

export default async function ResultadosPage({
  params,
}: PageProps<"/admin/examenes/[id]/resultados">) {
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

  const { data: sesiones } = await supabase
    .from("exam_sesiones")
    .select(
      "id_sesion, parent_part, email_cli, completado, iniciado_en, created_at, puntaje, aprobado, resultado_notificado, participantes(nombre), exam_respuestas(es_correcta)"
    )
    .eq("parent_exam", examId)
    .order("created_at", { ascending: false });

  const filas = (sesiones ?? []).map((s) => ({
    id_sesion: s.id_sesion,
    parent_part: s.parent_part,
    nombre: s.participantes?.nombre ?? "—",
    email: s.email_cli,
    completado: s.completado,
    iniciado_en: s.iniciado_en,
    created_at: s.created_at,
    puntaje: s.puntaje,
    aprobado: s.aprobado,
    resultado_notificado: s.resultado_notificado,
    pendientesCalificar: (s.exam_respuestas ?? []).filter(
      (r) => r.es_correcta === null
    ).length,
  }));

  const hayAprobadosSinNotificar = filas.some(
    (f) => f.aprobado === true && !f.resultado_notificado
  );

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {examen.certificaciones?.nombre}
      </p>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Resultados — {examen.titulo}
          </h1>
          <p className="text-sm text-slate-500">
            Aprueba/desaprueba cada intento. Marcar no notifica — usa el botón
            de notificar cuando estés listo para avisarles por correo.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={`/admin/examenes/${examId}/resultados/exportar`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Exportar a Excel
          </a>
          {hayAprobadosSinNotificar && (
            <AccionBoton
              action={notificarAprobados.bind(null, examId)}
              label="Notificar aprobados por correo"
              pendingLabel="Enviando…"
              className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
              silencioso
            />
          )}
        </div>
      </div>

      {filas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay intentos de examen registrados.
          </p>
        </div>
      ) : (
        <ResultadosAgrupados examId={examId} filas={filas} />
      )}
    </div>
  );
}
