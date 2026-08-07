"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function VerificarForm() {
  const router = useRouter();
  const supabase = createClient();

  const [factorId, setFactorId] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [verificando, setVerificando] = useState(false);

  useEffect(() => {
    supabase.auth.mfa.listFactors().then(({ data, error }) => {
      if (error) {
        setError("No se pudo cargar tu método de verificación.");
        setCargando(false);
        return;
      }
      const verificado = data.totp.find((f) => f.status === "verified");
      if (!verificado) {
        // No debería pasar (el middleware solo manda aquí si hay un factor
        // verificado), pero por si acaso deja seguir sin bloquear al admin.
        router.push("/admin");
        return;
      }
      setFactorId(verificado.id);
      setCargando(false);
    });
  }, [router, supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!factorId) return;

    setVerificando(true);
    setError(null);

    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: codigo.trim(),
    });

    if (error) {
      setError("Código incorrecto o expirado. Intenta de nuevo.");
      setVerificando(false);
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  if (cargando) {
    return <p className="text-center text-sm text-slate-400">Cargando…</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="codigo" className="text-sm font-medium text-slate-700">
          Código de 6 dígitos
        </label>
        <input
          id="codigo"
          name="codigo"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          maxLength={6}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
          placeholder="123456"
          className="rounded-lg border border-slate-300 px-3 py-2 text-center text-lg tracking-[0.4em] text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={verificando || codigo.length !== 6}
        className="mt-2 rounded-lg bg-[#0d1b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {verificando ? "Verificando…" : "Verificar"}
      </button>
    </form>
  );
}
