"use client";

import { useState } from "react";
import { useConfirmDialog } from "@/components/confirm-dialog/confirm-dialog-context";
import { useToast } from "@/components/toast/toast-context";
import { marcarPedidoCompletado } from "../../actions";

export function CompletarPedidoBoton({
  idPedido,
  requierePassword,
  requiereGuia,
}: {
  idPedido: number;
  requierePassword: boolean;
  requiereGuia: boolean;
}) {
  const { confirmar, pedirTexto } = useConfirmDialog();
  const { showToast } = useToast();
  const [pendiente, setPendiente] = useState(false);

  async function manejarClick() {
    const ok = await confirmar("Esto marcará el pedido como completado y entregado. ¿Confirmas?", {
      titulo: "Completar pedido",
    });
    if (!ok) return;

    let password: string | undefined;
    let guia: string | undefined;

    if (requierePassword) {
      const valor = await pedirTexto("Ingresa tu contraseña para confirmar:", "", "password");
      if (valor === null) return;
      password = valor;
    }

    if (requiereGuia) {
      const valor = await pedirTexto("Número de guía de despacho:");
      if (valor === null) return;
      guia = valor.trim();
      if (!guia) {
        showToast("error", "La guía de despacho es obligatoria.");
        return;
      }
    }

    setPendiente(true);
    const resultado = await marcarPedidoCompletado(idPedido, password, guia);
    setPendiente(false);
    showToast(resultado.success ? "success" : "error", resultado.message ?? "");
  }

  return (
    <button
      type="button"
      onClick={manejarClick}
      disabled={pendiente}
      className="text-sm font-medium"
      style={{ color: "hsl(var(--primary))" }}
    >
      {pendiente ? "Guardando…" : "Marcar como completado"}
    </button>
  );
}
