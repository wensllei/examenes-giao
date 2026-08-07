"use client";

import { AccionBoton } from "@/components/accion-boton";
import { toggleModoPrueba, regenerarTokenPrueba } from "./actions";

export function ModoPruebaPanel({
  examId,
  modoPrueba,
  tokenPrueba,
}: {
  examId: number;
  modoPrueba: boolean;
  tokenPrueba: string | null;
}) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-amber-900">Modo prueba</p>
          <p className="text-xs text-amber-700">
            Oculta el examen del listado público y genera una URL privada con
            token para probarlo sin afectar datos de producción.
          </p>
        </div>
        <AccionBoton
          action={toggleModoPrueba.bind(null, examId, !modoPrueba)}
          label={modoPrueba ? "Desactivar modo prueba" : "Activar modo prueba"}
          pendingLabel="…"
          className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
          silencioso
        />
      </div>

      {modoPrueba && tokenPrueba && (
        <div className="mt-3 flex items-center gap-2">
          <code className="flex-1 truncate rounded-lg bg-white px-3 py-2 text-xs text-slate-700">
            {tokenPrueba}
          </code>
          <AccionBoton
            action={regenerarTokenPrueba.bind(null, examId)}
            label="Regenerar"
            pendingLabel="…"
            className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-medium text-amber-800 transition hover:bg-amber-100"
            silencioso
          />
        </div>
      )}
    </div>
  );
}
