"use client";

import { useActionState, useEffect, useRef } from "react";
import { useToast } from "@/components/toast/toast-context";
import { useConfirmDialog } from "@/components/confirm-dialog/confirm-dialog-context";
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
  /** Si viene, pide confirmación (modal, no window.confirm) antes de enviar. */
  confirmMessage?: string;
  /** Si es true, no muestra el mensaje inline bajo el botón (solo el toast). */
  silencioso?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(action, initial);
  const { showToast } = useToast();
  const { confirmar } = useConfirmDialog();
  const ultimoVisto = useRef(state);
  const formRef = useRef<HTMLFormElement>(null);
  // El modal es asíncrono — no se puede decidir sync dentro de onSubmit
  // como con window.confirm. Se previene el envío SIEMPRE la primera vez,
  // se espera la confirmación, y si el usuario acepta se reenvía el form
  // marcando este flag para que esa segunda vuelta ya no vuelva a
  // interceptarse (si no, quedaría en loop).
  const confirmadoRef = useRef(false);

  useEffect(() => {
    if (state !== ultimoVisto.current && state.message) {
      showToast(state.success ? "success" : "error", state.message);
    }
    ultimoVisto.current = state;
  }, [state, showToast]);

  async function manejarSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!confirmMessage || confirmadoRef.current) {
      confirmadoRef.current = false;
      return;
    }
    e.preventDefault();
    const ok = await confirmar(confirmMessage, { peligroso: true });
    if (ok) {
      confirmadoRef.current = true;
      formRef.current?.requestSubmit();
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      <form ref={formRef} action={formAction} onSubmit={manejarSubmit}>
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
