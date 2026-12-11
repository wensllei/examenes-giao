"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useConfirmDialog } from "./confirm-dialog-context";

/** Modal único, montado en el layout raíz — atiende confirmar()/pedirTexto() de cualquier parte del sistema. */
export function ConfirmDialogHost() {
  const { peticion, resolverConfirm, resolverPrompt } = useConfirmDialog();
  const [valorPrompt, setValorPrompt] = useState("");

  useEffect(() => {
    if (peticion?.tipo === "prompt") setValorPrompt(peticion.valorInicial);
  }, [peticion]);

  if (!peticion) return null;

  const esConfirm = peticion.tipo === "confirm";
  const peligroso = esConfirm ? peticion.opciones?.peligroso : false;

  function cerrar() {
    if (esConfirm) resolverConfirm(false);
    else resolverPrompt(null);
  }

  return (
    <Dialog open onClose={cerrar} className="relative z-50">
      <div className="fixed inset-0 bg-slate-900/40" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
          <DialogTitle className="text-base font-semibold text-slate-900">
            {esConfirm
              ? (peticion.opciones?.titulo ?? "¿Confirmas esta acción?")
              : peticion.mensaje}
          </DialogTitle>

          {esConfirm && (
            <p className="mt-2 text-sm text-slate-600">{peticion.mensaje}</p>
          )}

          {!esConfirm && (
            <input
              type={peticion.tipoInput}
              autoFocus
              value={valorPrompt}
              onChange={(e) => setValorPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  resolverPrompt(valorPrompt);
                }
              }}
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              autoFocus={esConfirm && peligroso}
              onClick={cerrar}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              autoFocus={esConfirm && !peligroso}
              onClick={() =>
                esConfirm ? resolverConfirm(true) : resolverPrompt(valorPrompt)
              }
              className={`rounded-lg px-3 py-2 text-sm font-semibold text-white transition ${
                peligroso
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-[#0d1b42] hover:bg-[#16295e]"
              }`}
            >
              {esConfirm ? (peticion.opciones?.textoConfirmar ?? "Sí, continuar") : "Aceptar"}
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
