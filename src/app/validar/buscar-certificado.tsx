"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  solicitarCodigoValidacion,
  verificarCodigoValidacion,
  type SolicitarCodigoState,
  type VerificarCodigoState,
} from "./actions";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const solicitarInicial: SolicitarCodigoState = { ok: false, existe: false, error: null, email: null };
const verificarInicial: VerificarCodigoState = { error: null };

/**
 * Búsqueda pública de certificados. Dos entradas válidas:
 *  - UUID (código del QR) → navega directo a /validar/[codigo], sin gate.
 *  - Correo → pide un código de 4 dígitos por email antes de mostrar nada
 *    (evita que alguien enumere correos al azar y vea quién tiene
 *    certificado con solo mirar la respuesta).
 */
export function BuscarCertificado() {
  const router = useRouter();
  const [valorInicial, setValorInicial] = useState("");
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [paso, setPaso] = useState<"buscar" | "codigo" | "resultados">("buscar");

  const [solicitarState, solicitarAction, solicitando] = useActionState(
    solicitarCodigoValidacion,
    solicitarInicial
  );
  const ultimoSolicitar = useRef(solicitarState);

  const [verificarState, verificarAction, verificando] = useActionState(
    verificarCodigoValidacion,
    verificarInicial
  );
  const ultimoVerificar = useRef(verificarState);

  useEffect(() => {
    if (solicitarState !== ultimoSolicitar.current && solicitarState.ok) {
      setEmail(solicitarState.email);
      if (solicitarState.existe) {
        setPaso("codigo");
      } else {
        setErrorLocal("Ese correo no tiene ningún certificado registrado con INACIEP/GIAO.");
      }
    }
    ultimoSolicitar.current = solicitarState;
  }, [solicitarState]);

  useEffect(() => {
    if (verificarState !== ultimoVerificar.current) {
      if (verificarState.redirectTo) {
        router.push(verificarState.redirectTo);
      } else if (verificarState.resultados) {
        setPaso("resultados");
      }
    }
    ultimoVerificar.current = verificarState;
  }, [verificarState, router]);

  function manejarBusqueda(formData: FormData) {
    const valor = String(formData.get("valor") ?? "").trim();
    setErrorLocal(null);

    if (UUID_RE.test(valor)) {
      router.push(`/validar/${valor}`);
      return;
    }

    if (valor.includes("@")) {
      const fd = new FormData();
      fd.set("email", valor.toLowerCase());
      solicitarAction(fd);
      return;
    }

    setErrorLocal("Ingresa tu correo electrónico o el código de validación de tu certificado.");
  }

  if (paso === "buscar") {
    return (
      <div>
        <form action={manejarBusqueda} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            name="valor"
            defaultValue={valorInicial}
            placeholder="Correo electrónico o código de validación"
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
          <button
            type="submit"
            disabled={solicitando}
            className="rounded-lg bg-[#0d1b42] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {solicitando ? "Enviando…" : "Buscar"}
          </button>
        </form>
        <p className="mt-2 text-center text-xs text-slate-400">
          Con tu correo te mandamos un código de verificación antes de mostrar
          nada — o pega directo el código del QR de tu certificado.
        </p>
        {errorLocal && (
          <p className="mt-3 text-center text-sm text-red-700">{errorLocal}</p>
        )}
      </div>
    );
  }

  if (paso === "codigo") {
    return (
      <div className="flex flex-col items-center gap-3">
        <p className="text-center text-sm text-slate-600">
          Enviamos un código de 4 dígitos a <strong>{email}</strong>. Escríbelo
          aquí para ver el detalle:
        </p>
        <form action={verificarAction} className="flex flex-col items-center gap-3">
          <input type="hidden" name="email" value={email ?? ""} />
          <input
            type="text"
            name="codigo"
            inputMode="numeric"
            maxLength={4}
            autoFocus
            placeholder="0000"
            className="w-32 rounded-lg border border-slate-300 px-4 py-2.5 text-center text-lg font-semibold tracking-[0.3em] text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
          {verificarState.error && (
            <p className="text-sm text-red-700">{verificarState.error}</p>
          )}
          <button
            type="submit"
            disabled={verificando}
            className="rounded-lg bg-[#0d1b42] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {verificando ? "Verificando…" : "Verificar"}
          </button>
        </form>
        <div className="flex items-center gap-4 text-xs">
          <button
            type="button"
            onClick={() => {
              const fd = new FormData();
              fd.set("email", email ?? "");
              solicitarAction(fd);
            }}
            className="font-medium text-slate-500 hover:text-slate-700 hover:underline"
          >
            Reenviar código
          </button>
          <button
            type="button"
            onClick={() => {
              setPaso("buscar");
              setEmail(null);
            }}
            className="font-medium text-slate-500 hover:text-slate-700 hover:underline"
          >
            Cambiar correo
          </button>
        </div>
      </div>
    );
  }

  // paso === "resultados"
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {verificarState.resultados?.length} coincidencias — elige la tuya
      </p>
      {verificarState.resultados?.map((r) => (
        <Link
          key={r.id_certificado}
          href={`/validar/${r.codigo_validacion}`}
          className="rounded-lg border border-slate-200 px-4 py-3 text-sm transition hover:border-[#7a1730] hover:bg-slate-50"
        >
          <div className="font-semibold text-slate-900">{r.nombre}</div>
          <div className="text-xs text-slate-500">{r.certificacion ?? "—"}</div>
          <div className="mt-0.5 font-mono text-xs text-slate-400">{r.folio}</div>
        </Link>
      ))}
    </div>
  );
}
