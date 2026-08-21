"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/toast/toast-context";
import { useConfirmDialog } from "@/components/confirm-dialog/confirm-dialog-context";
import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = { success: true, message: null };

/**
 * Fila con el link público + "Copiar link" + "Regenerar link". Junta los dos
 * botones en un solo componente para poder mostrar el resultado de
 * "Regenerar" en su propia línea DEBAJO de todo el bloque (no apretujado al
 * lado del código, como quedaba con <AccionBoton> genérico) — el toast
 * global ya avisa también, esto es el respaldo visible en la tarjeta.
 */
export function LinkEncuestaRow({
  url,
  regenerarAction,
}: {
  url: string;
  regenerarAction: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction, isPending] = useActionState(regenerarAction, initialState);
  const { showToast } = useToast();
  const { confirmar } = useConfirmDialog();
  const ultimoVisto = useRef(state);
  const [copiado, setCopiado] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmadoRef = useRef(false);

  useEffect(() => {
    if (state !== ultimoVisto.current && state.message) {
      showToast(state.success ? "success" : "error", state.message);
    }
    ultimoVisto.current = state;
  }, [state, showToast]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Sin acceso al portapapeles — el link sigue visible como texto para copiar a mano.
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <code className="truncate rounded bg-slate-50 px-2 py-1 text-xs text-slate-600">
          {url}
        </code>
        <button
          type="button"
          onClick={copiar}
          className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
        >
          {copiado ? "¡Copiado!" : "Copiar link"}
        </button>
        <form
          ref={formRef}
          action={formAction}
          onSubmit={async (e) => {
            if (confirmadoRef.current) {
              confirmadoRef.current = false;
              return;
            }
            e.preventDefault();
            const ok = await confirmar(
              "El anterior deja de funcionar de inmediato.",
              { titulo: "¿Regenerar el link?", peligroso: true }
            );
            if (ok) {
              confirmadoRef.current = true;
              formRef.current?.requestSubmit();
            }
          }}
        >
          <button
            type="submit"
            disabled={isPending}
            className="rounded-md border border-amber-300 px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50"
          >
            {isPending ? "Regenerando…" : "Regenerar link"}
          </button>
        </form>
      </div>
      {state.message && (
        <p
          className={`text-xs ${state.success ? "text-emerald-600" : "text-red-600"}`}
        >
          {state.message}
        </p>
      )}
    </div>
  );
}
