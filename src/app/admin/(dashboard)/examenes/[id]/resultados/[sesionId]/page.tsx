import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import {
  obtenerCertificadoDeSesion,
  folioCertificado,
  cronologiaTexto,
} from "@/lib/exam/certificados";
import {
  calificarRespuesta,
  marcarTodasCorrectas,
  marcarAprobado,
} from "../actions";

const TIPO_LABELS: Record<string, string> = {
  multiple: "Opción múltiple",
  verdadero_falso: "Verdadero / Falso",
  texto_libre: "Texto libre",
};

export default async function DetalleResultadoPage({
  params,
}: PageProps<"/admin/examenes/[id]/resultados/[sesionId]">) {
  await requireAdmin();
  const { id, sesionId } = await params;
  const examId = Number(id);
  const idSesion = Number(sesionId);

  const supabase = createAdminClient();

  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("*, participantes(nombre), examenes(titulo, puntaje_min)")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion) notFound();

  const preguntasIds = (sesion.preguntas_json as number[] | null) ?? [];

  const [{ data: items }, { data: respuestas }, certificado] = await Promise.all([
    supabase.from("banco_items").select("*").in("id_item", preguntasIds),
    supabase.from("exam_respuestas").select("*").eq("parent_sesion", idSesion),
    obtenerCertificadoDeSesion(supabase, idSesion),
  ]);

  const itemsPorId = new Map((items ?? []).map((it) => [it.id_item, it]));
  const respuestasPorPregunta = new Map(
    (respuestas ?? []).map((r) => [r.parent_pregunta, r])
  );

  const pendientes = (respuestas ?? []).filter(
    (r) => r.es_correcta === null
  ).length;

  return (
    <div>
      <Link
        href={`/admin/examenes/${examId}/resultados`}
        className="mb-4 inline-block text-xs font-medium text-slate-500 hover:text-slate-700"
      >
        ← Volver a resultados
      </Link>

      <div className="mb-6 flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            {sesion.participantes?.nombre}
          </h1>
          <p className="text-sm text-slate-500">{sesion.email_cli}</p>
          <p className="mt-2 text-sm text-slate-600">
            Puntaje: {sesion.puntaje != null ? `${sesion.puntaje}%` : "—"} ·
            Mínimo para aprobar: {sesion.examenes?.puntaje_min}%
          </p>
          {certificado && (
            <>
              <p className="mt-1 text-sm font-medium text-emerald-700">
                Certificado: {folioCertificado(certificado)}
                {!certificado.certificado.condicion && (
                  <span className="ml-2 text-xs font-normal text-red-600">
                    (Inactivo)
                  </span>
                )}
              </p>
              {certificado.eventos.length > 1 && (
                <p className="text-xs text-slate-400">
                  Cronología: {cronologiaTexto(certificado)}
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${
              sesion.aprobado === true
                ? "bg-emerald-50 text-emerald-700"
                : sesion.aprobado === false
                  ? "bg-red-50 text-red-700"
                  : "bg-slate-100 text-slate-500"
            }`}
          >
            {sesion.aprobado === true
              ? "Aprobado"
              : sesion.aprobado === false
                ? "No aprobado"
                : "Pendiente"}
          </span>
          {sesion.iniciado_en ? (
            <div className="flex gap-2 text-xs">
              <form action={marcarAprobado.bind(null, idSesion, examId, true)}>
                <button
                  type="submit"
                  className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  Aprobar
                </button>
              </form>
              <form action={marcarAprobado.bind(null, idSesion, examId, false)}>
                <button
                  type="submit"
                  className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 font-medium text-red-700 hover:bg-red-100"
                >
                  Desaprobar
                </button>
              </form>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              No presentó el examen todavía.
            </p>
          )}
        </div>
      </div>

      {pendientes > 0 && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <span>
            {pendientes} respuesta{pendientes === 1 ? "" : "s"} de texto libre
            sin calificar.
          </span>
          <form action={marcarTodasCorrectas.bind(null, idSesion, examId)}>
            <button type="submit" className="font-medium underline">
              Marcar todas correctas
            </button>
          </form>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {preguntasIds.map((idItem, i) => {
          const item = itemsPorId.get(idItem);
          const respuesta = respuestasPorPregunta.get(idItem);
          if (!item) return null;

          return (
            <div
              key={idItem}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="mb-2 flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400">
                  #{i + 1}
                </span>
                <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {TIPO_LABELS[item.tipo] ?? item.tipo}
                </span>
              </div>
              <p className="mb-2 text-sm text-slate-900">{item.pregunta}</p>

              {!respuesta ? (
                <p className="text-sm italic text-slate-400">Sin responder</p>
              ) : (
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="text-slate-700">
                    <span className="font-medium">Respondió:</span>{" "}
                    {respuesta.respuesta}
                  </p>

                  {item.tipo !== "texto_libre" ? (
                    <p
                      className={`mt-1 text-xs font-medium ${
                        respuesta.es_correcta
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {respuesta.es_correcta ? "Correcta" : "Incorrecta"}
                      {!respuesta.es_correcta &&
                        item.respuesta_correcta &&
                        ` — correcta: ${item.respuesta_correcta}`}
                    </p>
                  ) : (
                    <div className="mt-2 flex items-center gap-3">
                      {respuesta.es_correcta === null ? (
                        <>
                          <form
                            action={calificarRespuesta.bind(
                              null,
                              respuesta.id_respuesta,
                              idSesion,
                              examId,
                              true
                            )}
                          >
                            <button
                              type="submit"
                              className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                            >
                              ✓ Correcta
                            </button>
                          </form>
                          <form
                            action={calificarRespuesta.bind(
                              null,
                              respuesta.id_respuesta,
                              idSesion,
                              examId,
                              false
                            )}
                          >
                            <button
                              type="submit"
                              className="rounded-lg bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                            >
                              ✗ Incorrecta
                            </button>
                          </form>
                        </>
                      ) : (
                        <span
                          className={`text-xs font-medium ${
                            respuesta.es_correcta
                              ? "text-emerald-700"
                              : "text-red-700"
                          }`}
                        >
                          Calificada: {respuesta.es_correcta ? "Correcta" : "Incorrecta"}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
