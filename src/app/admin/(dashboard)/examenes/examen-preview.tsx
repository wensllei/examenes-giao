"use client";

import { RichTextContent } from "@/components/rich-text/rich-text-content";

/** Igual formato que /examen/instrucciones: "DD/MM/AAAA hora: HH:MM:SS". */
function formatFechaHora(valorDatetimeLocal: string): string {
  const d = new Date(valorDatetimeLocal);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} hora: ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Espejo de /examen/instrucciones — para que el admin vea, mientras arma el
 * examen, exactamente cómo le va a llegar al participante (título,
 * descripción, imagen/pauta, mensaje de instrucciones, y el botón de
 * comenzar en su estado real según la fecha de inicio) antes de guardar.
 */
export function ExamenPreview({
  certNombre,
  titulo,
  certDescripcion,
  imagenUrl,
  numPreguntas,
  tiempoTotalMin,
  puntajeMin,
  msgInicio,
  fechaInicio,
}: {
  certNombre: string | null;
  titulo: string;
  certDescripcion: string;
  imagenUrl: string | null;
  numPreguntas: number;
  tiempoTotalMin: number;
  puntajeMin: number;
  msgInicio: string;
  /** Valor crudo del <input type="datetime-local"> (hora local del navegador). */
  fechaInicio: string;
}) {
  const fecha = fechaInicio ? new Date(fechaInicio) : null;
  const disponible = !fecha || Number.isNaN(fecha.getTime()) || fecha <= new Date();

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="mb-3 text-center text-xs font-medium uppercase tracking-wide text-slate-400">
        Así lo ve el participante
      </p>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-center text-xs font-medium uppercase tracking-wide text-slate-400">
          {certNombre || "Certificación"}
        </p>
        <h1 className="mb-1 text-center text-lg font-semibold text-slate-900">
          {titulo || "Título del examen"}
        </h1>
        <div className="mb-4">
          <RichTextContent
            html={certDescripcion}
            className="text-center text-sm text-slate-500"
          />
        </div>

        {imagenUrl && (
          <div className="mb-6 flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagenUrl}
              alt="Curso"
              className="max-h-56 w-full rounded-lg border border-slate-200 object-contain"
            />
            <p className="text-xs text-slate-400">
              Confirma que este examen corresponde al curso que tomaste.
            </p>
          </div>
        )}

        <div className="mb-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xl font-bold text-[#0d1b42]">{numPreguntas}</div>
            <div className="text-xs text-slate-500">preguntas</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xl font-bold text-[#0d1b42]">{tiempoTotalMin}</div>
            <div className="text-xs text-slate-500">minutos</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xl font-bold text-[#0d1b42]">{puntajeMin}%</div>
            <div className="text-xs text-slate-500">para aprobar</div>
          </div>
        </div>

        <RichTextContent html={msgInicio} className="mb-6 text-sm text-slate-600" />

        <p className="mb-6 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          No cierres ni recargues el navegador una vez que inicies — el examen
          no se puede pausar y el cronómetro no se detiene.
        </p>

        <div className="flex flex-col items-center gap-2">
          <span
            className={`rounded-lg px-5 py-2.5 text-sm font-semibold text-white ${
              disponible ? "bg-emerald-600" : "cursor-not-allowed bg-red-600 opacity-70"
            }`}
          >
            Comenzar examen
          </span>
          {!disponible && (
            <p className="text-center text-xs text-slate-500">
              Disponible a partir del {formatFechaHora(fechaInicio)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
