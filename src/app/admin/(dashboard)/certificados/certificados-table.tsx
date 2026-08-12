"use client";

import { useMemo, useState } from "react";
import { AccionBoton } from "@/components/accion-boton";
import type { FilaCertificado } from "@/lib/exam/certificados";
import { toggleCondicionCertificado } from "./actions";

export type { FilaCertificado };

function formatFecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-MX", {
    dateStyle: "medium",
    timeZone: "America/Mexico_City",
  });
}

function estaVencido(vigencia: string | null): boolean {
  if (!vigencia) return false;
  return new Date(vigencia).getTime() < Date.now();
}

export function CertificadosTable({
  filas,
  mostrarCertificacion = true,
}: {
  filas: FilaCertificado[];
  /** false cuando la tabla ya vive dentro de la página de una certificación
   * específica — la columna sería redundante ahí. */
  mostrarCertificacion?: boolean;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [condicion, setCondicion] = useState<"todos" | "activo" | "inactivo">("todos");
  const [vigencia, setVigencia] = useState<"todos" | "vigente" | "vencido">("todos");

  const certificacionesDisponibles = useMemo(
    () => Array.from(new Set(filas.map((f) => f.parent_cert_nombre))).sort(),
    [filas]
  );
  const [certFiltro, setCertFiltro] = useState<string>("todas");

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return filas.filter((f) => {
      if (condicion === "activo" && !f.condicion) return false;
      if (condicion === "inactivo" && f.condicion) return false;
      const vencido = estaVencido(f.vigencia);
      if (vigencia === "vigente" && vencido) return false;
      if (vigencia === "vencido" && !vencido) return false;
      if (mostrarCertificacion && certFiltro !== "todas" && f.parent_cert_nombre !== certFiltro)
        return false;
      if (!q) return true;
      return (
        f.nombre.toLowerCase().includes(q) ||
        f.email.toLowerCase().includes(q) ||
        f.folio.toLowerCase().includes(q)
      );
    });
  }, [filas, busqueda, condicion, vigencia, certFiltro, mostrarCertificacion]);

  return (
    <div className="flex w-full max-w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, correo o folio…"
          className="w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0d1b42] focus:outline-none"
        />
        {mostrarCertificacion && (
          <select
            value={certFiltro}
            onChange={(e) => setCertFiltro(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0d1b42] focus:outline-none"
          >
            <option value="todas">Todas las certificaciones</option>
            {certificacionesDisponibles.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
        <select
          value={condicion}
          onChange={(e) => setCondicion(e.target.value as typeof condicion)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0d1b42] focus:outline-none"
        >
          <option value="todos">Activos e inactivos</option>
          <option value="activo">Solo activos</option>
          <option value="inactivo">Solo inactivos</option>
        </select>
        <select
          value={vigencia}
          onChange={(e) => setVigencia(e.target.value as typeof vigencia)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0d1b42] focus:outline-none"
        >
          <option value="todos">Vigentes y vencidos</option>
          <option value="vigente">Solo vigentes</option>
          <option value="vencido">Solo vencidos</option>
        </select>
        <span className="text-xs text-slate-400">
          {filtradas.length} de {filas.length}
        </span>
      </div>

      <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1300px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Folio</th>
              <th className="px-4 py-3 font-medium">Nombre</th>
              <th className="px-4 py-3 font-medium">Email</th>
              {mostrarCertificacion && (
                <th className="px-4 py-3 font-medium">Certificación</th>
              )}
              <th className="px-4 py-3 font-medium">Prefijo</th>
              <th className="px-4 py-3 font-medium">N.° serie</th>
              <th className="px-4 py-3 font-medium">Tipo</th>
              <th className="px-4 py-3 font-medium">Sede</th>
              <th className="px-4 py-3 font-medium">Condición</th>
              <th className="px-4 py-3 font-medium">Fecha de emisión</th>
              <th className="px-4 py-3 font-medium">Vigencia</th>
              <th className="px-4 py-3 font-medium">Estado de vigencia</th>
              <th className="px-4 py-3 font-medium">Participante del sistema</th>
              <th className="px-4 py-3 font-medium">Alta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtradas.map((f) => {
              const vencido = estaVencido(f.vigencia);
              return (
                <tr key={f.id_certificado}>
                  <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">
                    {f.folio}
                    {f.cronologia && (
                      <div className="mt-0.5 font-sans text-[11px] text-slate-400">
                        {f.cronologia}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-900">{f.nombre}</td>
                  <td className="px-4 py-3 text-slate-600">{f.email}</td>
                  {mostrarCertificacion && (
                    <td className="px-4 py-3 text-slate-600">{f.parent_cert_nombre}</td>
                  )}
                  <td className="px-4 py-3 text-slate-600">{f.prefijo}</td>
                  <td className="px-4 py-3 text-slate-600">{f.numero_serie}</td>
                  <td className="px-4 py-3 text-slate-600">{f.tipo_estudiante}</td>
                  <td className="px-4 py-3 text-slate-600">{f.sede}</td>
                  <td className="px-4 py-3">
                    <AccionBoton
                      action={toggleCondicionCertificado.bind(
                        null,
                        f.id_certificado,
                        !f.condicion
                      )}
                      label={f.condicion ? "Activo" : "Inactivo"}
                      pendingLabel="…"
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition hover:opacity-75 ${
                        f.condicion
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                      confirmMessage={
                        f.condicion
                          ? `¿Desactivar el certificado de "${f.nombre}"? Se marcará como Inactivo (revocado).`
                          : `¿Reactivar el certificado de "${f.nombre}"?`
                      }
                      silencioso
                    />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatFecha(f.emision)}</td>
                  <td className={`px-4 py-3 ${vencido ? "font-medium text-red-600" : "text-slate-600"}`}>
                    {formatFecha(f.vigencia)}
                  </td>
                  <td className="px-4 py-3">
                    {f.vigencia ? (
                      <span
                        className={
                          vencido
                            ? "text-xs font-semibold text-red-600"
                            : "text-xs font-medium text-emerald-600"
                        }
                      >
                        {vencido ? "Vencido" : "Vigente"}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {f.parent_participante ? (
                      f.parent_participante.nombre
                    ) : (
                      <span className="text-xs italic text-slate-400">
                        — histórico (sin cuenta en este sistema)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">
                    {formatFecha(f.created_at)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
