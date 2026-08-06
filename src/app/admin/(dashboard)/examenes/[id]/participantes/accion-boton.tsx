"use client";

import { useActionState } from "react";
import type { AccionState } from "./actions";

const initial: AccionState = { success: true, message: null };

export function AccionBoton({
  action,
  label,
  pendingLabel = "…",
  className = "font-medium text-[#0d1b42] hover:underline",
}: {
  action: (prevState: AccionState, formData: FormData) => Promise<AccionState>;
  label: string;
  pendingLabel?: string;
  className?: string;
}) {
  const [state, formAction, isPending] = useActionState(action, initial);

  return (
    <span className="inline-flex flex-col items-start">
      <form action={formAction}>
        <button type="submit" disabled={isPending} className={className}>
          {isPending ? pendingLabel : label}
        </button>
      </form>
      {state.message && (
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
