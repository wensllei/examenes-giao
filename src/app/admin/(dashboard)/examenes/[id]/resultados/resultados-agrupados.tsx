"use client";

import { useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast/toast-context";
import { marcarAprobadoMasivo } from "./actions";

type Fila = {
  id_sesion: number;
  parent_part: number | null;
  nombre: string;
  email: string;
  completado: boolean;
  iniciado_en: string | null;
  created_at: string;
  puntaje: number | null;
  aprobado: boolean | null;
  resultado_notificado: boolean;
  pendientesCalificar: number;
};

type Grupo = {
  clave: string;
  nombre: string;
  email: string;
  intentos: Fila[];
};

function formatFecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  });
}

function EstadoBadge({ aprobado }: { aprobado: boolean | null }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        aprobado === true
          ? "bg-emerald-50 text-emerald-700"
          : aprobado === false
            ? "bg-red-50 text-red-700"
            : "bg-slate-100 text-slate-500"
      }`}
    >
      {aprobado === true ? "Aprobado" : aprobado === false ? "No aprobado" : "Pendiente"}
    </span>
  );
}

/** Agrupa los intentos por participante — cada quien puede tener más de una
 * sesión (reintentos), y verlas sueltas como filas idénticas de nombre
 * repetido hacía difícil ubicar a alguien en exámenes con muchos intentos. */
export function ResultadosAgrupados({
  examId,
  filas,
}: {
  examId: number;
  filas: Fila[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const { showToast } = useToast();
  const router = useRouter();

  const grupos = useMemo<Grupo[]>(() => {
    const mapa = new Map<string, Grupo>();

    for (const f of filas) {
      const clave = f.parent_part != null ? `p${f.parent_part}` : `e${f.email.toLowerCase()}`;
      const existente = mapa.get(clave);
      if (existente) {
        existente.intentos.push(f);
      } else {
        mapa.set(clave, { clave, nombre: f.nombre, email: f.email, intentos: [f] });
      }
    }

    // Los intentos ya llegan ordenados por created_at desc (orden de la query);
    // se conserva ese orden dentro de cada grupo. Los grupos se ordenan por el
    // intento más reciente, igual que el orden plano de antes.
    return Array.from(mapa.values()).sort((a, b) => {
      const ta = new Date(a.intentos[0].created_at).getTime();
      const tb = new Date(b.intentos[0].created_at).getTime();
      return tb - ta;
    });
  }, [filas]);

  return (
    <form ref={formRef} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {grupos.map((g) => {
          const ultimo = g.intentos[0];
          const totalPendientes = g.intentos.reduce(
            (acc, i) => acc + i.pendientesCalificar,
            0
          );

          return (
            <details
              key={g.clave}
              className="group rounded-xl border border-slate-200 bg-white"
              open={g.intentos.length === 1}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <svg
                    className="h-3 w-3 shrink-0 text-slate-400 transition group-open:rotate-90"
                    viewBox="0 0 8 8"
                    fill="currentColor"
                  >
                    <path d="M0 0l6 4-6 4z" />
                  </svg>
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900">{g.nombre}</div>
                    <div className="truncate text-xs text-slate-400">{g.email}</div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {g.intentos.length > 1 && (
                    <span className="text-xs text-slate-400">
                      {g.intentos.length} intentos
                    </span>
                  )}
                  {totalPendientes > 0 && (
                    <span className="text-xs font-medium text-amber-600">
                      {totalPendientes} sin calificar
                    </span>
                  )}
                  <EstadoBadge aprobado={ultimo.aprobado} />
                </div>
              </summary>

              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {g.intentos.map((f) => {
                  const puedeCalificar = Boolean(f.iniciado_en);
                  return (
                    <div
                      key={f.id_sesion}
                      className="flex items-center gap-4 px-4 py-3 text-sm"
                    >
                      <input
                        type="checkbox"
                        name="sesion_ids"
                        value={f.id_sesion}
                        disabled={!puedeCalificar}
                        className="h-4 w-4 rounded border-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
                      />
                      <div className="w-40 shrink-0 text-xs text-slate-500">
                        {formatFecha(f.created_at)}
                      </div>
                      <div className="w-36 shrink-0 text-xs text-slate-600">
                        {f.completado ? (
                          <>Completado {formatFecha(f.iniciado_en)}</>
                        ) : f.iniciado_en ? (
                          <span className="font-medium text-amber-700">En progreso</span>
                        ) : (
                          <span className="text-slate-400">Sin iniciar</span>
                        )}
                      </div>
                      <div className="w-16 shrink-0 text-slate-600">
                        {f.puntaje != null ? `${f.puntaje}%` : "—"}
                      </div>
                      <div className="flex flex-1 items-center gap-2">
                        <EstadoBadge aprobado={f.aprobado} />
                        {f.aprobado === true && (
                          <span
                            className={
                              f.resultado_notificado
                                ? "text-xs text-emerald-600"
                                : "text-xs text-slate-400"
                            }
                          >
                            {f.resultado_notificado ? "✓ notificado" : "sin notificar"}
                          </span>
                        )}
                        {f.pendientesCalificar > 0 && (
                          <span className="text-xs font-medium text-amber-600">
                            {f.pendientesCalificar} sin calificar
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/admin/examenes/${examId}/resultados/${f.id_sesion}`}
                        className="shrink-0 text-xs font-medium text-[#0d1b42] hover:underline"
                      >
                        Ver respuestas
                      </Link>
                    </div>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>

      <div className="flex items-center gap-3 text-sm">
        <button
          type="button"
          onClick={() => {
            const fd = new FormData(formRef.current!);
            const ids = fd.getAll("sesion_ids");
            if (ids.length === 0) {
              showToast("error", "No seleccionaste ningún participante.");
              return;
            }
            const query = ids.map((id) => `sesion=${id}`).join("&");
            router.push(`/admin/examenes/${examId}/resultados/revisar?${query}`);
          }}
          className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700 hover:bg-emerald-100"
        >
          Marcar seleccionados: Aprobado
        </button>
        <button
          type="button"
          onClick={async () => {
            const fd = new FormData(formRef.current!);
            const r = await marcarAprobadoMasivo(examId, false, fd);
            showToast(r.success ? "success" : "error", r.message ?? "");
          }}
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 font-medium text-red-700 hover:bg-red-100"
        >
          Marcar seleccionados: No aprobado
        </button>
      </div>
    </form>
  );
}
