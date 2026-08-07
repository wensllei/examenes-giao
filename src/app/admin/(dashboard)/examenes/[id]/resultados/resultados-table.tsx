"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast/toast-context";
import { AccionBoton } from "@/components/accion-boton";
import { marcarAprobado, marcarAprobadoMasivo } from "./actions";

type Fila = {
  id_sesion: number;
  nombre: string;
  email: string;
  completado: boolean;
  iniciado_en: string | null;
  puntaje: number | null;
  aprobado: boolean | null;
  resultado_notificado: boolean;
  pendientesCalificar: number;
};

function formatFecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function ResultadosTable({
  examId,
  filas,
}: {
  examId: number;
  filas: Fila[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const { showToast } = useToast();
  const router = useRouter();

  return (
    <form ref={formRef} className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-8 px-4 py-3" />
              <th className="px-4 py-3 font-medium">Participante</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Puntaje</th>
              <th className="px-4 py-3 font-medium">Resultado</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filas.map((f) => {
              const puedeCalificar = Boolean(f.iniciado_en);
              return (
              <tr key={f.id_sesion}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    name="sesion_ids"
                    value={f.id_sesion}
                    disabled={!puedeCalificar}
                    className="h-4 w-4 rounded border-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{f.nombre}</div>
                  <div className="text-xs text-slate-400">{f.email}</div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {f.completado ? (
                    <>Completado {formatFecha(f.iniciado_en)}</>
                  ) : f.iniciado_en ? (
                    <span className="font-medium text-amber-700">En progreso</span>
                  ) : (
                    <span className="text-slate-400">Sin iniciar</span>
                  )}
                  {f.pendientesCalificar > 0 && (
                    <div className="mt-0.5 font-medium text-amber-600">
                      {f.pendientesCalificar} respuesta
                      {f.pendientesCalificar === 1 ? "" : "s"} sin calificar
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {f.puntaje != null ? `${f.puntaje}%` : "—"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        f.aprobado === true
                          ? "bg-emerald-50 text-emerald-700"
                          : f.aprobado === false
                            ? "bg-red-50 text-red-700"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {f.aprobado === true
                        ? "Aprobado"
                        : f.aprobado === false
                          ? "No aprobado"
                          : "Pendiente"}
                    </span>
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
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-3 text-xs">
                    <Link
                      href={`/admin/examenes/${examId}/resultados/${f.id_sesion}`}
                      className="font-medium text-[#0d1b42] hover:underline"
                    >
                      Ver respuestas
                    </Link>
                    {puedeCalificar ? (
                      <AccionBoton
                        action={marcarAprobado.bind(null, f.id_sesion, examId, false)}
                        label="Desaprobar"
                        pendingLabel="…"
                        className="font-medium text-red-600 hover:underline"
                        silencioso
                      />
                    ) : (
                      <span
                        className="text-slate-300"
                        title="No presentó el examen todavía"
                      >
                        Desaprobar
                      </span>
                    )}
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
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
