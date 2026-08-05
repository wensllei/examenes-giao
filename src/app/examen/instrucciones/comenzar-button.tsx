"use client";

import { useActionState } from "react";
import { comenzarExamen, type ComenzarState } from "./actions";

const initialState: ComenzarState = { error: null };

export function ComenzarButton() {
  const [state, formAction, isPending] = useActionState(comenzarExamen, initialState);

  return (
    <form action={formAction} className="flex flex-col items-center gap-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-[#0d1b42] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Preparando examen…" : "Comenzar examen"}
      </button>
    </form>
  );
}
