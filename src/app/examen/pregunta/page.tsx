import Image from "next/image";
import Link from "next/link";
import { cargarSesionActiva } from "@/lib/exam/cargar-sesion-activa";
import { guardarRespuesta, saltarPregunta } from "./actions";
import { Timer } from "./timer";
import { FinalizarButton } from "./finalizar-button";

export default async function PreguntaPage({
  searchParams,
}: PageProps<"/examen/pregunta">) {
  const { supabase, sesion, examen, restante } = await cargarSesionActiva();

  const preguntasIds = (sesion.preguntas_json as number[] | null) ?? [];
  const { q } = await searchParams;
  const currentIndex = Math.min(
    Math.max(Number(q ?? 0) || 0, 0),
    Math.max(preguntasIds.length - 1, 0)
  );

  const [{ data: items }, { data: respuestas }] = await Promise.all([
    supabase.from("banco_items").select("*").in("id_item", preguntasIds),
    supabase
      .from("exam_respuestas")
      .select("parent_pregunta, respuesta")
      .eq("parent_sesion", sesion.id_sesion),
  ]);

  const itemsPorId = new Map((items ?? []).map((it) => [it.id_item, it]));
  const respuestasPorId = new Map(
    (respuestas ?? []).map((r) => [r.parent_pregunta, r.respuesta])
  );

  const preguntaActualId = preguntasIds[currentIndex];
  const preguntaActual = itemsPorId.get(preguntaActualId);
  const respuestaActual = respuestasPorId.get(preguntaActualId) ?? "";
  const todasRespondidas =
    preguntasIds.length > 0 && respuestasPorId.size >= preguntasIds.length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Image src="/logo.png" alt="INACIEP" width={120} height={31} />
          <div className="flex items-center gap-3">
            <Timer segundosIniciales={restante} />
            <FinalizarButton destacado={todasRespondidas} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-6">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
          {examen.titulo}
        </p>

        {todasRespondidas && (
          <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            Ya respondiste todas las preguntas. Puedes revisar cualquiera
            arriba, o dar clic en <strong>&quot;Terminar examen&quot;</strong>{" "}
            cuando estés listo.
          </p>
        )}

        <div className="mb-6 flex flex-wrap gap-1.5">
          {preguntasIds.map((id, i) => {
            const respondida = respuestasPorId.has(id);
            const esActual = i === currentIndex;
            return (
              <Link
                key={id}
                href={`/examen/pregunta?q=${i}`}
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition ${
                  esActual
                    ? "bg-[#0d1b42] text-white"
                    : respondida
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-200 text-slate-500"
                }`}
              >
                {i + 1}
              </Link>
            );
          })}
        </div>

        {!preguntaActual ? (
          <p className="text-sm text-slate-500">
            No se pudo cargar esta pregunta.
          </p>
        ) : (
          <form
            action={guardarRespuesta}
            key={preguntaActualId}
            className="rounded-2xl border border-slate-200 bg-white p-6"
          >
            <input type="hidden" name="id_item" value={preguntaActualId} />
            <input type="hidden" name="current_index" value={currentIndex} />

            <p className="mb-5 text-sm font-medium text-slate-500">
              Pregunta {currentIndex + 1} de {preguntasIds.length}
            </p>
            <p className="mb-6 text-base text-slate-900">
              {preguntaActual.pregunta}
            </p>

            {preguntaActual.tipo === "multiple" && (
              <div className="flex flex-col gap-3">
                {(
                  [
                    ["A", preguntaActual.opcion_a],
                    ["B", preguntaActual.opcion_b],
                    ["C", preguntaActual.opcion_c],
                    ["D", preguntaActual.opcion_d],
                  ] as const
                ).map(([letra, texto]) => {
                  if (!texto) return null;
                  return (
                    <label
                      key={letra}
                      className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700 transition hover:border-[#0d1b42] has-[:checked]:border-[#0d1b42] has-[:checked]:bg-slate-50"
                    >
                      <input
                        type="radio"
                        name="respuesta"
                        value={letra}
                        defaultChecked={respuestaActual === letra}
                        required
                        className="mt-0.5"
                      />
                      <span>
                        <strong>{letra}.</strong> {texto}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {preguntaActual.tipo === "verdadero_falso" && (
              <div className="flex flex-col gap-3">
                {(["Verdadero", "Falso"] as const).map((opcion) => (
                  <label
                    key={opcion}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700 transition hover:border-[#0d1b42] has-[:checked]:border-[#0d1b42] has-[:checked]:bg-slate-50"
                  >
                    <input
                      type="radio"
                      name="respuesta"
                      value={opcion}
                      defaultChecked={respuestaActual === opcion}
                      required
                    />
                    {opcion}
                  </label>
                ))}
              </div>
            )}

            {preguntaActual.tipo === "texto_libre" && (
              <textarea
                name="respuesta"
                rows={5}
                autoFocus
                defaultValue={respuestaActual}
                placeholder="Escribe tu respuesta…"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
              />
            )}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="submit"
                className="rounded-lg bg-[#0d1b42] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e]"
              >
                Guardar y continuar
              </button>
              <button
                type="submit"
                formAction={saltarPregunta}
                formNoValidate
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Responder más tarde
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
