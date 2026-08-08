"use client";

import { RichTextContent } from "@/components/rich-text/rich-text-content";

/**
 * Espejo de /examen/instrucciones — para que el admin vea, mientras arma el
 * examen, exactamente cómo le va a llegar al participante (título,
 * descripción, imagen/pauta, mensaje de instrucciones) antes de guardar.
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
}: {
  certNombre: string | null;
  titulo: string;
  certDescripcion: string;
  imagenUrl: string | null;
  numPreguntas: number;
  tiempoTotalMin: number;
  puntajeMin: number;
  msgInicio: string;
}) {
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

        <div className="flex justify-center">
          <span className="rounded-lg bg-[#0d1b42] px-5 py-2.5 text-sm font-semibold text-white opacity-60">
            Comenzar examen
          </span>
        </div>
      </div>
    </div>
  );
}
