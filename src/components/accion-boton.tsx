"use client";

import { useActionState, useEffect, useRef } from "react";
import { useToast } from "@/components/toast/toast-context";
import type { ActionState } from "@/lib/action-state";

const initial: ActionState = { success: true, message: null };

/**
 * Botón genérico para Server Actions que devuelven ActionState. Muestra un
 * mensaje inline junto al botón Y dispara un toast global — así la
 * confirmación de "la acción sí pasó" queda visible aunque el usuario ya
 * haya scrolleado lejos del botón.
 */
export function AccionBoton({
  action,
  label,
  pendingLabel = "…",
  className = "font-medium text-[#0d1b42] hover:underline",
  confirmMessage,
  silencioso = false,
}: {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  label: string;
  pendingLabel?: string;
  className?: string;
  /** Si viene, pide confirmación (window.confirm) antes de enviar. */
  confirmMessage?: string;
  /** Si es true, no muestra el mensaje inline bajo el botón (solo el toast). */
  silencioso?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(action, initial);
  const { showToast } = useToast();
  const ultimoVisto = useRef(state);

  useEffect(() => {
    if (state !== ultimoVisto.current && state.message) {
      showToast(state.success ? "success" : "error", state.message);
    }
    ultimoVisto.current = state;
  }, [state, showToast]);

  return (
    <span className="inline-flex flex-col items-start">
      <form
        action={formAction}
        onSubmit={(e) => {
          if (confirmMessage && !window.confirm(confirmMessage)) {
            e.preventDefault();
          }
        }}
      >
        <button type="submit" disabled={isPending} className={className}>
          {isPending ? pendingLabel : label}
        </button>
      </form>
      {!silencioso && state.message && (
        <span
          className={`mt-0.5 max-w-[220px] text-[11px] leading-tight ${
            state.success ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {state.message}
        </span>
      )}
    </span>
  );
}
