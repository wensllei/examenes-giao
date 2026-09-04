"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AccionBoton } from "@/components/accion-boton";
import { useScrollCarga } from "@/hooks/use-scroll-carga";
import {
  estadoParticipante,
  ESTADO_PARTICIPANTE_LABELS,
  type EstadoParticipante,
} from "@/lib/exam/participantes-estado";
import {
  generarCredenciales,
  reenviarCredenciales,
  crearNuevoIntento,
  eliminarParticipante,
} from "./actions";

const ESTADO_PAGO_LABELS: Record<string, string> = {
  pagado: "Pagado",
  pendiente: "Pendiente",
  cortesia: "Cortesía",
  fallido: "Fallido",
};

const ESTADO_PAGO_STYLES: Record<string, string> = {
  pagado: "bg-emerald-50 text-emerald-700",
  pendiente: "bg-amber-50 text-amber-700",
  cortesia: "bg-sky-50 text-sky-700",
  fallido: "bg-red-50 text-red-700",
};

const ESTADO_FILTRO_STYLES: Record<EstadoParticipante, string> = {
  pendiente: "text-slate-500",
  notificado: "text-sky-600",
  completado: "text-emerald-600",
};

const TIPO_ESTUDIANTE_LABELS: Record<string, string> = { R: "Regular", S: "Suficiencia" };

function formatoFecha(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  });
}

type Sesion = {
  id_sesion: number;
  password_exam: string;
  completado: boolean;
  puntaje: number | null;
  aprobado: boolean | null;
  iniciado_en: string | null;
  email_enviado: boolean;
  email_enviado_en: string | null;
  email_visto_en: string | null;
  created_at: string;
};

export type FilaParticipante = {
  id_participante: number;
  nombre: string;
  email: string;
  stat_pag: string;
  monto: number | null;
  tipo_estudiante: string;
  exam_sesiones: Sesion[] | null;
};

export function ParticipantesTable({
  participantes,
  examId,
  exportarHref,
}: {
  participantes: FilaParticipante[];
  examId: number;
  exportarHref: string;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoParticipante | "todos">("todos");
  const [tipoFiltro, setTipoFiltro] = useState<"todos" | "R" | "S">("todos");

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return participantes.filter((p) => {
      const ultima = p.exam_sesiones?.[0];
      if (estadoFiltro !== "todos" && estadoParticipante(ultima) !== estadoFiltro) return false;
      if (tipoFiltro !== "todos" && p.tipo_estudiante !== tipoFiltro) return false;
      if (!q) return true;
      return p.nombre.toLowerCase().includes(q) || p.email.toLowerCase().includes(q);
    });
  }, [participantes, busqueda, estadoFiltro, tipoFiltro]);

  const conteos = useMemo(() => {
    const c: Record<EstadoParticipante, number> = { pendiente: 0, notificado: 0, completado: 0 };
    for (const p of participantes) {
      c[estadoParticipante(p.exam_sesiones?.[0])]++;
    }
    return c;
  }, [participantes]);

  const { visibles, sentinelRef } = useScrollCarga(filtrados.length);
  const visiblesFilas = filtrados.slice(0, visibles);
  const numColumnas = 4;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre o correo…"
          className="w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0d1b42] focus:outline-none"
        />
        <select
          value={estadoFiltro}
          onChange={(e) => setEstadoFiltro(e.target.value as typeof estadoFiltro)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0d1b42] focus:outline-none"
        >
          <option value="todos">Todos los estados</option>
          <option value="pendiente">
            Pendiente ({conteos.pendiente})
          </option>
          <option value="notificado">
            Notificado ({conteos.notificado})
          </option>
          <option value="completado">
            Completado ({conteos.completado})
          </option>
        </select>
        <select
          value={tipoFiltro}
          onChange={(e) => setTipoFiltro(e.target.value as typeof tipoFiltro)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0d1b42] focus:outline-none"
        >
          <option value="todos">Regular y suficiencia</option>
          <option value="R">Solo regular</option>
          <option value="S">Solo suficiencia</option>
        </select>
        <span className="text-xs text-slate-400">
          {filtrados.length} de {participantes.length}
        </span>
        <a
          href={exportarHref}
          className="ml-auto rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
        >
          Exportar todo
        </a>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Participante</th>
              <th className="px-4 py-3 font-medium">Pago</th>
              <th className="px-4 py-3 font-medium">Credenciales / estado</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visiblesFilas.map((p) => {
              const sesiones = p.exam_sesiones ?? [];
              const ultimaSesion = sesiones[0];
              const puedeEliminar = sesiones.every((s) => !s.iniciado_en);
              const estado = estadoParticipante(ultimaSesion);

              return (
                <tr key={p.id_participante}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900">{p.nombre}</span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          p.tipo_estudiante === "R"
                            ? "bg-slate-100 text-slate-600"
                            : "bg-violet-50 text-violet-700"
                        }`}
                      >
                        {TIPO_ESTUDIANTE_LABELS[p.tipo_estudiante] ?? p.tipo_estudiante}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">{p.email}</div>
                    {sesiones.length > 1 && (
                      <div className="mt-0.5 text-xs text-slate-400">
                        {sesiones.length} intentos
                      </div>
                    )}
                    <div
                      className={`mt-1 text-xs font-medium ${ESTADO_FILTRO_STYLES[estado]}`}
                    >
                      {ESTADO_PARTICIPANTE_LABELS[estado]}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        ESTADO_PAGO_STYLES[p.stat_pag] ?? "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {ESTADO_PAGO_LABELS[p.stat_pag] ?? p.stat_pag}
                    </span>
                    {p.monto != null && (
                      <div className="mt-1 text-xs text-slate-400">
                        ${Number(p.monto).toLocaleString("es-MX")}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!ultimaSesion ? (
                      <AccionBoton
                        action={generarCredenciales.bind(null, p.id_participante)}
                        label="Generar credenciales"
                        pendingLabel="Generando…"
                        className="text-xs font-medium text-[#0d1b42] hover:underline"
                      />
                    ) : (
                      <div className="text-xs">
                        <div className="text-slate-600">
                          Usuario: <span className="font-mono">{p.email}</span>
                        </div>
                        <div className="text-slate-600">
                          Contraseña:{" "}
                          <span className="font-mono font-semibold">
                            {ultimaSesion.password_exam}
                          </span>
                        </div>
                        <div className="mt-1">
                          {ultimaSesion.completado ? (
                            <span
                              className={
                                ultimaSesion.aprobado
                                  ? "font-medium text-emerald-700"
                                  : ultimaSesion.aprobado === false
                                    ? "font-medium text-red-700"
                                    : "font-medium text-amber-700"
                              }
                            >
                              Completado
                              {ultimaSesion.puntaje != null && ` — ${ultimaSesion.puntaje}%`}{" "}
                              (
                              {ultimaSesion.aprobado === true
                                ? "aprobado"
                                : ultimaSesion.aprobado === false
                                  ? "no aprobado"
                                  : "pendiente de calificar"}
                              )
                            </span>
                          ) : ultimaSesion.iniciado_en ? (
                            <span className="font-medium text-amber-700">En progreso</span>
                          ) : (
                            <span className="font-medium text-slate-500">Sin iniciar</span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className={
                              ultimaSesion.email_enviado ? "text-emerald-600" : "text-slate-400"
                            }
                          >
                            {ultimaSesion.email_enviado
                              ? `✓ correo enviado${
                                  formatoFecha(ultimaSesion.email_enviado_en)
                                    ? ` (${formatoFecha(ultimaSesion.email_enviado_en)})`
                                    : ""
                                }`
                              : "correo no enviado"}
                          </span>
                          {ultimaSesion.email_enviado && (
                            <span
                              className={
                                ultimaSesion.email_visto_en ? "text-emerald-600" : "text-slate-400"
                              }
                              title="Detectado por un pixel de seguimiento — orientativo, no 100% infalible."
                            >
                              {ultimaSesion.email_visto_en
                                ? `· visto ${formatoFecha(ultimaSesion.email_visto_en)}`
                                : "· sin abrir aún"}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <AccionBoton
                            action={reenviarCredenciales.bind(null, ultimaSesion.id_sesion)}
                            label="Reenviar"
                            pendingLabel="Enviando…"
                          />
                          <AccionBoton
                            action={crearNuevoIntento.bind(null, p.id_participante)}
                            label="Nuevo intento"
                            pendingLabel="Creando…"
                          />
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3 text-xs">
                      <Link
                        href={`/admin/examenes/${examId}/participantes/${p.id_participante}/editar`}
                        className="font-medium text-[#0d1b42] hover:underline"
                      >
                        Editar
                      </Link>
                      {puedeEliminar && (
                        <AccionBoton
                          action={eliminarParticipante.bind(null, p.id_participante, examId)}
                          label="Eliminar"
                          pendingLabel="Eliminando…"
                          className="font-medium text-red-600 hover:underline"
                          confirmMessage={`¿Eliminar a "${p.nombre}"? Si tenía credenciales generadas, se borran también (dejan de funcionar).`}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {visibles < filtrados.length && (
              <tr aria-hidden>
                <td colSpan={numColumnas} className="p-0">
                  <div ref={sentinelRef} className="h-1 w-full" />
                </td>
              </tr>
            )}
            {filtrados.length > 0 && (
              <tr>
                <td colSpan={numColumnas} className="px-4 py-2 text-xs text-slate-400">
                  {Math.min(visibles, filtrados.length)} de {filtrados.length} registro
                  {filtrados.length === 1 ? "" : "s"}
                  {filtrados.length !== participantes.length &&
                    ` (filtrados de ${participantes.length} en total)`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
