import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";

export default async function EncuestaResultadosPage({
  params,
}: PageProps<"/admin/encuestas/[id]/resultados">) {
  await requireAdmin();
  const { id } = await params;
  const encuestaId = Number(id);

  const supabase = createAdminClient();
  const [{ data: encuesta }, { data: preguntas }, { count: totalCompletas }] =
    await Promise.all([
      supabase.from("encuestas").select("*").eq("id_encuesta", encuestaId).single(),
      supabase
        .from("encuesta_preguntas")
        .select("*, encuesta_respuestas(respuesta_texto, respuesta_opcion, respuesta_escala, respuesta_imagen_url, encuesta_sesiones!inner(completado_en))")
        .eq("parent_encuesta", encuestaId)
        .order("orden", { ascending: true }),
      supabase
        .from("encuesta_sesiones")
        .select("id_sesion", { count: "exact", head: true })
        .eq("parent_encuesta", encuestaId)
        .not("completado_en", "is", null),
    ]);

  if (!encuesta) notFound();

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            {encuesta.titulo}
          </p>
          <h1 className="text-xl font-semibold text-slate-900">Resultados</h1>
          <p className="mt-1 text-sm text-slate-500">
            {totalCompletas ?? 0} respuesta{(totalCompletas ?? 0) === 1 ? "" : "s"} completada
            {(totalCompletas ?? 0) === 1 ? "" : "s"}.
          </p>
        </div>
        <Link
          href="/admin/encuestas"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
        >
          Volver a encuestas
        </Link>
      </div>

      {!totalCompletas ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay respuestas completadas.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {(preguntas ?? []).map((p) => {
            // Solo se cuentan respuestas de sesiones que sí terminaron —
            // el filtro !inner ya trajo únicamente esas filas (unión con
            // encuesta_sesiones filtrada arriba se hace en el select).
            const respuestas = (p.encuesta_respuestas ?? []).filter(
              (r) => r.encuesta_sesiones?.completado_en
            );

            return (
              <div key={p.id_pregunta} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="font-medium text-slate-900">{p.texto}</p>
                <p className="mb-3 text-xs text-slate-400">
                  {respuestas.length} respuesta{respuestas.length === 1 ? "" : "s"}
                </p>

                {(p.tipo === "opcion_multiple" || p.tipo === "si_no") && (
                  <ConteoOpciones
                    respuestas={respuestas.map((r) => r.respuesta_opcion)}
                    opciones={
                      p.tipo === "si_no"
                        ? ["si", "no"]
                        : (p.opciones as string[] | null) ?? []
                    }
                  />
                )}

                {p.tipo === "escala" && (
                  <EscalaResumen
                    valores={respuestas
                      .map((r) => r.respuesta_escala)
                      .filter((v): v is number => v != null)}
                    max={p.escala_max ?? 5}
                  />
                )}

                {p.tipo === "texto_libre" && (
                  <ul className="flex flex-col gap-1.5 text-sm text-slate-700">
                    {respuestas.length === 0 && (
                      <li className="text-slate-400">Sin respuestas.</li>
                    )}
                    {respuestas.map((r, i) => (
                      <li key={i} className="rounded-lg bg-slate-50 px-3 py-2">
                        {r.respuesta_texto || <span className="text-slate-400">(vacío)</span>}
                      </li>
                    ))}
                  </ul>
                )}

                {p.tipo === "imagen" && (
                  <div className="flex flex-wrap gap-3">
                    {respuestas.length === 0 && (
                      <p className="text-sm text-slate-400">Sin imágenes.</p>
                    )}
                    {respuestas.map(
                      (r, i) =>
                        r.respuesta_imagen_url && (
                          <a
                            key={i}
                            href={r.respuesta_imagen_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={r.respuesta_imagen_url}
                              alt="Respuesta"
                              className="h-24 w-24 rounded-lg border border-slate-200 object-cover"
                            />
                          </a>
                        )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ConteoOpciones({
  respuestas,
  opciones,
}: {
  respuestas: (string | null)[];
  opciones: string[];
}) {
  const total = respuestas.length;
  const conteo = new Map<string, number>();
  for (const r of respuestas) {
    if (!r) continue;
    conteo.set(r, (conteo.get(r) ?? 0) + 1);
  }

  return (
    <div className="flex flex-col gap-1.5">
      {opciones.map((op) => {
        const n = conteo.get(op) ?? 0;
        const pct = total > 0 ? Math.round((n / total) * 100) : 0;
        return (
          <div key={op} className="flex items-center gap-2 text-sm">
            <span className="w-32 shrink-0 truncate text-slate-600">{op}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#0d1b42]"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-16 shrink-0 text-right text-xs text-slate-500">
              {n} ({pct}%)
            </span>
          </div>
        );
      })}
    </div>
  );
}

function EscalaResumen({ valores, max }: { valores: number[]; max: number }) {
  const promedio =
    valores.length > 0
      ? (valores.reduce((a, b) => a + b, 0) / valores.length).toFixed(1)
      : "—";

  return (
    <div className="flex items-center gap-4 text-sm">
      <span className="text-2xl font-bold text-[#0d1b42]">{promedio}</span>
      <span className="text-slate-500">promedio sobre {max}</span>
    </div>
  );
}
