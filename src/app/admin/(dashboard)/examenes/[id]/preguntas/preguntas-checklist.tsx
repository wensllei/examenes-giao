"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

type Pregunta = { id_item: number; pregunta: string; tipo: string };
type Grupo = { id_banco: number; nombre: string; preguntas: Pregunta[] };

const TIPO_LABELS: Record<string, string> = {
  multiple: "Opción múltiple",
  verdadero_falso: "Verdadero / Falso",
  texto_libre: "Texto libre",
};

export function PreguntasChecklist({
  grupos,
  seleccionadas,
  action,
}: {
  grupos: Grupo[];
  seleccionadas: Set<number>;
  action: (formData: FormData) => Promise<void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  function setGrupo(idBanco: number, marcar: boolean) {
    const form = formRef.current;
    if (!form) return;
    form
      .querySelectorAll<HTMLInputElement>(`input[data-banco="${idBanco}"]`)
      .forEach((el) => {
        el.checked = marcar;
      });
  }

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-6">
      {grupos.map((grupo) => (
        <div
          key={grupo.id_banco}
          className="rounded-xl border border-slate-200 bg-white p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {grupo.nombre}
            </h3>
            <div className="flex gap-3 text-xs">
              <button
                type="button"
                onClick={() => setGrupo(grupo.id_banco, true)}
                className="font-medium text-[#0d1b42] hover:underline"
              >
                Seleccionar todas
              </button>
              <button
                type="button"
                onClick={() => setGrupo(grupo.id_banco, false)}
                className="font-medium text-slate-500 hover:underline"
              >
                Ninguna
              </button>
            </div>
          </div>

          {grupo.preguntas.length === 0 ? (
            <p className="text-xs text-slate-400">
              Este banco no tiene preguntas activas.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {grupo.preguntas.map((p) => (
                <label
                  key={p.id_item}
                  className="flex cursor-pointer items-start gap-2 text-sm text-slate-700"
                >
                  <input
                    type="checkbox"
                    name="item_ids"
                    value={p.id_item}
                    data-banco={grupo.id_banco}
                    defaultChecked={seleccionadas.has(p.id_item)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300"
                  />
                  <span>
                    {p.pregunta}{" "}
                    <span className="text-xs text-slate-400">
                      ({TIPO_LABELS[p.tipo] ?? p.tipo})
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      ))}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="rounded-lg bg-[#0d1b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e]"
        >
          Guardar pool de preguntas
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/examenes")}
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
