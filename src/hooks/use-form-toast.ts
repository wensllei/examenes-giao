"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast/toast-context";
import type { FormActionState } from "@/lib/action-state";

/**
 * Conecta un form de crear/editar (useActionState) al toast global: éxito
 * en verde + navega a redirectTo si viene; error en rojo (además del
 * mensaje inline en rojo que el propio form ya suele mostrar).
 *
 * La Server Action ya NO debe llamar redirect() ella misma en el caso de
 * éxito — debe devolver { error: null, success: true, redirectTo, message }
 * y dejar que este hook navegue, para que el toast alcance a mostrarse.
 */
export function useFormToast(state: FormActionState) {
  const { showToast } = useToast();
  const router = useRouter();
  const ultimo = useRef(state);

  useEffect(() => {
    if (state !== ultimo.current) {
      if (state.success) {
        showToast("success", state.message ?? "Guardado correctamente.");
        if (state.redirectTo) router.push(state.redirectTo);
      } else if (state.error) {
        showToast("error", state.error);
      }
    }
    ultimo.current = state;
  }, [state, showToast, router]);
}
