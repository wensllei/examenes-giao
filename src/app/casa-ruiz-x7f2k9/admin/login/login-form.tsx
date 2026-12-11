"use client";

import { useActionState } from "react";
import { iniciarSesionAdmin } from "../actions";
import { useFormToast } from "@/hooks/use-form-toast";
import type { FormActionState } from "@/lib/action-state";

const initial: FormActionState = { error: null };

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(iniciarSesionAdmin, initial);
  useFormToast(state);

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Usuario
        <input type="text" name="usuario" required autoFocus className="input" autoComplete="username" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Contraseña
        <input type="password" name="password" required className="input" autoComplete="current-password" />
      </label>
      {state.error && <p className="text-sm font-medium" style={{ color: "hsl(var(--destructive))" }}>{state.error}</p>}
      <button type="submit" className="btn btn-primary" disabled={isPending}>
        {isPending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
