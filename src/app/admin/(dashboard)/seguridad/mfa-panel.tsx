"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useConfirmDialog } from "@/components/confirm-dialog/confirm-dialog-context";

type Estado =
  | { paso: "cargando" }
  | { paso: "sin-activar" }
  | { paso: "activo"; factorId: string }
  | { paso: "enrolando"; factorId: string; qrCode: string; secret: string };

export function MfaPanel() {
  const supabase = createClient();
  const { confirmar } = useConfirmDialog();
  const [estado, setEstado] = useState<Estado>({ paso: "cargando" });
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);

  async function cargarFactores() {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) {
      setError("No se pudo cargar el estado de tu verificación en dos pasos.");
      setEstado({ paso: "sin-activar" });
      return;
    }
    const verificado = data.totp.find((f) => f.status === "verified");
    setEstado(verificado ? { paso: "activo", factorId: verificado.id } : { paso: "sin-activar" });
  }

  useEffect(() => {
    cargarFactores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function iniciarActivacion() {
    setError(null);
    setOk(null);
    setProcesando(true);

    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `admin-${Date.now()}`,
    });

    setProcesando(false);

    if (error || !data.totp) {
      setError("No se pudo iniciar la activación. Intenta de nuevo.");
      return;
    }

    setEstado({
      paso: "enrolando",
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
    });
  }

  async function cancelarActivacion(factorId: string) {
    setProcesando(true);
    await supabase.auth.mfa.unenroll({ factorId });
    setProcesando(false);
    setCodigo("");
    setError(null);
    setEstado({ paso: "sin-activar" });
  }

  async function confirmarActivacion(e: React.FormEvent, factorId: string) {
    e.preventDefault();
    setProcesando(true);
    setError(null);

    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: codigo.trim(),
    });

    setProcesando(false);

    if (error) {
      setError("Código incorrecto. Revisa la hora de tu teléfono e intenta de nuevo.");
      return;
    }

    setCodigo("");
    setOk("Verificación en dos pasos activada.");
    setEstado({ paso: "activo", factorId });
  }

  async function desactivar(factorId: string) {
    const ok = await confirmar(
      "Volverás a entrar solo con tu contraseña.",
      { titulo: "¿Desactivar la verificación en dos pasos?", peligroso: true }
    );
    if (!ok) return;
    setProcesando(true);
    setError(null);
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    setProcesando(false);

    if (error) {
      setError("No se pudo desactivar.");
      return;
    }
    setOk("Verificación en dos pasos desactivada.");
    setEstado({ paso: "sin-activar" });
  }

  if (estado.paso === "cargando") {
    return <p className="text-sm text-slate-400">Cargando…</p>;
  }

  return (
    <div className="max-w-lg rounded-xl border border-slate-200 bg-white p-5">
      {ok && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {ok}
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {estado.paso === "sin-activar" && (
        <div>
          <p className="mb-3 text-sm text-slate-600">
            No tienes verificación en dos pasos activada. Cualquiera con tu
            contraseña puede entrar al panel.
          </p>
          <button
            type="button"
            onClick={iniciarActivacion}
            disabled={procesando}
            className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {procesando ? "Generando…" : "Activar verificación en dos pasos"}
          </button>
        </div>
      )}

      {estado.paso === "activo" && (
        <div>
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-emerald-700">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            Verificación en dos pasos activada.
          </p>
          <button
            type="button"
            onClick={() => desactivar(estado.factorId)}
            disabled={procesando}
            className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Desactivar
          </button>
        </div>
      )}

      {estado.paso === "enrolando" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-600">
            Escanea este código con Google Authenticator (o la app que uses)
            y luego ingresa el código de 6 dígitos que te muestre.
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={estado.qrCode}
            alt="Código QR para Google Authenticator"
            className="mx-auto h-48 w-48 rounded-lg border border-slate-200"
          />

          <div className="text-center">
            <p className="text-xs text-slate-400">¿No puedes escanear? Ingresa esta clave manualmente:</p>
            <code className="text-xs font-medium text-slate-700">{estado.secret}</code>
          </div>

          <form
            onSubmit={(e) => confirmarActivacion(e, estado.factorId)}
            className="flex flex-col gap-3"
          >
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className="rounded-lg border border-slate-300 px-3 py-2 text-center text-lg tracking-[0.4em] text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={procesando || codigo.length !== 6}
                className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {procesando ? "Verificando…" : "Confirmar y activar"}
              </button>
              <button
                type="button"
                onClick={() => cancelarActivacion(estado.factorId)}
                disabled={procesando}
                className="text-sm font-medium text-slate-500 hover:text-slate-700"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
