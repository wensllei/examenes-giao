import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { toggleActivaPregunta, eliminarPregunta } from "./actions";

const TIPO_LABELS: Record<string, string> = {
  texto_libre: "Texto libre",
  opcion_multiple: "Opción múltiple",
  escala: "Escala",
  si_no: "Sí / No",
  imagen: "Sube imagen",
};

export default async function EncuestaPreguntasPage({
  params,
}: PageProps<"/admin/encuestas/[id]/preguntas">) {
  await requireAdmin();
  const { id } = await params;
  const encuestaId = Number(id);

  const supabase = createAdminClient();
  const [{ data: encuesta }, { data: preguntas }] = await Promise.all([
    supabase.from("encuestas").select("*").eq("id_encuesta", encuestaId).single(),
    supabase
      .from("encuesta_preguntas")
      .select("*")
      .eq("parent_encuesta", encuestaId)
      .order("orden", { ascending: true }),
  ]);

  if (!encuesta) notFound();

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            {encuesta.titulo}
          </p>
          <h1 className="text-xl font-semibold text-slate-900">Preguntas</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/encuestas"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Volver a encuestas
          </Link>
          <Link
            href={`/admin/encuestas/${encuestaId}/preguntas/nueva`}
            className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
          >
            Agregar pregunta
          </Link>
        </div>
      </div>

      {!preguntas || preguntas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay preguntas — la encuesta no se puede responder hasta
            que agregues al menos una.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {preguntas.map((p, i) => (
            <div
              key={p.id_pregunta}
              className={`rounded-xl border bg-white p-4 ${
                p.activa ? "border-slate-200" : "border-slate-200 opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-400">
                    #{i + 1}
                  </p>
                  <p className="font-medium text-slate-900">{p.texto}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                      {TIPO_LABELS[p.tipo] ?? p.tipo}
                    </span>
                    {p.requerida && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                        Obligatoria
                      </span>
                    )}
                    {p.imagen_url && (
                      <span className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 font-medium text-sky-700">
                        Con imagen
                      </span>
                    )}
                    {!p.activa && (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-500">
                        Desactivada
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs">
                  <Link
                    href={`/admin/encuestas/${encuestaId}/preguntas/${p.id_pregunta}/editar`}
                    className="font-medium text-[#0d1b42] hover:underline"
                  >
                    Editar
                  </Link>
                  <AccionBoton
                    action={toggleActivaPregunta.bind(
                      null,
                      encuestaId,
                      p.id_pregunta,
                      !p.activa
                    )}
                    label={p.activa ? "Desactivar" : "Activar"}
                    pendingLabel="Guardando…"
                    className="font-medium text-slate-500 hover:underline"
                  />
                  <AccionBoton
                    action={eliminarPregunta.bind(null, encuestaId, p.id_pregunta)}
                    label="Eliminar"
                    pendingLabel="Eliminando…"
                    className="font-medium text-red-600 hover:underline"
                    confirmMessage="¿Eliminar esta pregunta? Solo se puede si todavía no tiene respuestas."
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
