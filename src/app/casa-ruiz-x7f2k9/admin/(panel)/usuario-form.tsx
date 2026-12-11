"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useFormToast } from "@/hooks/use-form-toast";
import type { FormActionState } from "@/lib/action-state";
import type { AdminCasaRuiz } from "@/lib/casaruiz/admins";

const initial: FormActionState = { error: null };

export function UsuarioForm({
  admin,
  action,
}: {
  admin?: AdminCasaRuiz;
  action: (prevState: FormActionState, formData: FormData) => Promise<FormActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initial);
  useFormToast(state);

  return (
    <form action={formAction} className="card flex flex-col gap-5 p-6">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Nombre
        <input name="nombre" defaultValue={admin?.nombre} required className="input" placeholder="Nombre completo" />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Usuario
        <input
          name="usuario"
          defaultValue={admin?.usuario}
          required
          className="input font-mono-data"
          placeholder="usuario de acceso"
          autoComplete="off"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Contraseña {admin ? "(dejar vacío para conservar la actual)" : ""}
        <input
          name="password"
          type="password"
          required={!admin}
          minLength={8}
          className="input"
          placeholder={admin ? "••••••••" : "Mínimo 8 caracteres"}
          autoComplete="new-password"
        />
      </label>

      {state.error && (
        <p className="text-sm font-medium" style={{ color: "hsl(var(--destructive))" }}>
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {isPending ? "Guardando…" : admin ? "Guardar cambios" : "Crear usuario"}
        </button>
        <Link href="/casa-ruiz-x7f2k9/admin/usuarios" className="btn btn-outline">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
