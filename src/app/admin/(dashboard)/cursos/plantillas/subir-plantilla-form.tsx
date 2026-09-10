"use client";

import { useActionState, useRef } from "react";
import { useFormToast } from "@/hooks/use-form-toast";
import { subirPlantillaDiploma, type PlantillaFormState } from "./actions";
import { FUENTES } from "@/lib/diplomas/fuentes";

const initialState: PlantillaFormState = { error: null };

export function SubirPlantillaForm() {
  const [state, formAction, isPending] = useActionState(subirPlantillaDiploma, initialState);
  useFormToast(state);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await formAction(formData);
        formRef.current?.reset();
      }}
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <div className="flex flex-1 flex-col gap-1.5">
        <label htmlFor="nombre" className="text-sm font-medium text-slate-700">
          Nombre de la plantilla
        </label>
        <input
          id="nombre"
          name="nombre"
          type="text"
          required
          placeholder="Diploma genérico INACIEP"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        <label htmlFor="archivo" className="text-sm font-medium text-slate-700">
          Archivo PDF (en blanco)
        </label>
        <input
          id="archivo"
          name="archivo"
          type="file"
          accept="application/pdf"
          required
          className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
        />
      </div>


      {/* <div className="flex flex-1 flex-col gap-1.5">
        <label htmlFor="fuente" className="text-sm font-medium text-slate-700">
          Tipografía
        </label>
        <select
          id="fuente"
          name="fuente"
          defaultValue="eb_garamond"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        >
          {FUENTES.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-400">Se puede cambiar después desde el picker.</p>
      </div> */}
      {/* NO QUIERO ESTE INPUT EN EL FORMULARIO, LO DEJO COMENTADO POR SI QUEREMOS VOLVER A USARLO EN EL FUTURO */}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-[#0d1b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Subiendo…" : "Subir plantilla"}
      </button>
      {state.error && (
        <p className="text-sm text-red-700 sm:basis-full">{state.error}</p>
      )}
    </form>
  );
}
