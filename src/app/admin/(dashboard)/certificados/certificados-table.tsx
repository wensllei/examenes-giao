"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AccionBoton } from "@/components/accion-boton";
import { useScrollCarga } from "@/hooks/use-scroll-carga";
import type { FilaCertificado } from "@/lib/exam/certificados";
import { toggleCondicionCertificado } from "./actions";
import { QrModal, type CertificadoQr } from "./qr-modal";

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
  exportarHref = "/admin/certificados/exportar",
  volverHref = "/admin/certificados",
}: {
  filas: FilaCertificado[];
  /** false cuando la tabla ya vive dentro de la página de una certificación
   * específica — la columna sería redundante ahí. */
  mostrarCertificacion?: boolean;
  /** Base del endpoint de exportación — se le agrega ?ids=1,2,3 si hay selección. */
  exportarHref?: string;
  /** A dónde debe regresar "Editar" al guardar/cancelar — la página desde la
   * que se abrió esta tabla (global o la de una certificación específica). */
  volverHref?: string;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [condicion, setCondicion] = useState<"todos" | "activo" | "inactivo">("todos");
  const [vigencia, setVigencia] = useState<"todos" | "vigente" | "vencido">("todos");
  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set());
  const [qrAbierto, setQrAbierto] = useState<CertificadoQr | null>(null);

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

  const idsFiltrados = useMemo(
    () => filtradas.map((f) => f.id_certificado),
    [filtradas]
  );
  const todosFiltradosSeleccionados =
    idsFiltrados.length > 0 && idsFiltrados.every((id) => seleccionados.has(id));

  function alternarSeleccion(id: number) {
    setSeleccionados((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  function alternarSeleccionarTodosFiltrados() {
    setSeleccionados((prev) => {
      if (todosFiltradosSeleccionados) {
        // Quita solo los que están filtrados ahora — conserva selección de otros filtros.
        const nuevo = new Set(prev);
        idsFiltrados.forEach((id) => nuevo.delete(id));
        return nuevo;
      }
      return new Set([...prev, ...idsFiltrados]);
    });
  }

  const urlExportarTodo = exportarHref;
  const urlExportarSeleccion = `${exportarHref}?ids=${Array.from(seleccionados).join(",")}`;
  const urlQrZip = `/api/certificados/qr-zip?ids=${Array.from(seleccionados).join(",")}`;
  const urlEditarConVolver = (id: number) =>
    `/admin/certificados/${id}/editar?volver=${encodeURIComponent(volverHref)}`;

  const { visibles, sentinelRef } = useScrollCarga(filtradas.length);
  const filasVisibles = filtradas.slice(0, visibles);
  const numColumnas = 15 + (mostrarCertificacion ? 1 : 0); // checkbox+13 columnas fijas+editar, +1 si se muestra Certificación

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

        <div className="ml-auto flex items-center gap-2">
          {seleccionados.size > 0 && (
            <>
              <span className="text-xs font-medium text-slate-500">
                {seleccionados.size} seleccionado{seleccionados.size === 1 ? "" : "s"}
              </span>
              <a
                href={urlExportarSeleccion}
                className="rounded-lg border border-[#0d1b42] px-3 py-1.5 text-xs font-medium text-[#0d1b42] transition hover:bg-slate-100"
              >
                Exportar selección
              </a>
              <a
                href={urlQrZip}
                className="rounded-lg border border-[#0d1b42] px-3 py-1.5 text-xs font-medium text-[#0d1b42] transition hover:bg-slate-100"
              >
                Descargar QRs (ZIP)
              </a>
              <button
                type="button"
                onClick={() => setSeleccionados(new Set())}
                className="text-xs font-medium text-slate-400 hover:text-slate-600"
              >
                Limpiar
              </button>
            </>
          )}
          <a
            href={urlExportarTodo}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Exportar todo
          </a>
        </div>
      </div>

      <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1600px] table-fixed text-left text-sm">
          <colgroup>
            <col className="w-10" />
            <col className="w-36" />
            <col className="w-44" />
            <col className="w-56" />
            {mostrarCertificacion && <col className="w-64" />}
            <col className="w-20" />
            <col className="w-20" />
            <col className="w-16" />
            <col className="w-16" />
            <col className="w-24" />
            <col className="w-32" />
            <col className="w-32" />
            <col className="w-28" />
            <col className="w-44" />
            <col className="w-32" />
            <col className="w-28" />
          </colgroup>
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3.5 font-medium">
                <input
                  type="checkbox"
                  checked={todosFiltradosSeleccionados}
                  onChange={alternarSeleccionarTodosFiltrados}
                  className="h-4 w-4 rounded border-slate-300"
                  title="Seleccionar todos los filtrados"
                />
              </th>
              <th className="px-4 py-3.5 font-medium">Folio</th>
              <th className="px-4 py-3.5 font-medium">Nombre</th>
              <th className="px-4 py-3.5 font-medium">Email</th>
              {mostrarCertificacion && (
                <th className="px-4 py-3.5 font-medium">Certificación</th>
              )}
              <th className="px-4 py-3.5 font-medium">Prefijo</th>
              <th className="px-4 py-3.5 font-medium">N.° serie</th>
              <th className="px-4 py-3.5 font-medium">Tipo</th>
              <th className="px-4 py-3.5 font-medium">Sede</th>
              <th className="px-4 py-3.5 font-medium">Condición</th>
              <th className="px-4 py-3.5 font-medium">Fecha de emisión</th>
              <th className="px-4 py-3.5 font-medium">Vigencia</th>
              <th className="px-4 py-3.5 font-medium">Estado de vigencia</th>
              <th className="px-4 py-3.5 font-medium">Participante del sistema</th>
              <th className="px-4 py-3.5 font-medium">Alta</th>
              <th className="sticky right-0 border-l border-slate-200 bg-slate-50 px-4 py-3.5 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filasVisibles.map((f) => {
              const vencido = estaVencido(f.vigencia);
              return (
                <tr key={f.id_certificado} className="align-top">
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={seleccionados.has(f.id_certificado)}
                      onChange={() => alternarSeleccion(f.id_certificado)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs font-medium text-slate-900">
                    {f.folio}
                    {f.cronologia && (
                      <div className="mt-0.5 font-sans text-[11px] text-slate-400">
                        {f.cronologia}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-slate-900">{f.nombre}</td>
                  <td className="truncate px-4 py-3.5 text-slate-600" title={f.email}>
                    {f.email}
                  </td>
                  {mostrarCertificacion && (
                    <td
                      className="px-4 py-3.5 text-slate-600"
                      title={f.parent_cert_nombre}
                    >
                      <span className="line-clamp-2">{f.parent_cert_nombre}</span>
                    </td>
                  )}
                  <td className="px-4 py-3.5 text-slate-600">{f.prefijo}</td>
                  <td className="px-4 py-3.5 text-slate-600">{f.numero_serie}</td>
                  <td className="px-4 py-3.5 text-slate-600">{f.tipo_estudiante}</td>
                  <td className="px-4 py-3.5 text-slate-600">{f.sede}</td>
                  <td className="px-4 py-3.5">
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
                  <td className="px-4 py-3.5 text-slate-600">{formatFecha(f.emision)}</td>
                  <td className={`px-4 py-3.5 ${vencido ? "font-medium text-red-600" : "text-slate-600"}`}>
                    {formatFecha(f.vigencia)}
                  </td>
                  <td className="px-4 py-3.5">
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
                  <td className="px-4 py-3.5 text-slate-600">
                    {f.parent_participante ? (
                      f.parent_participante.nombre
                    ) : (
                      <span className="text-xs italic text-slate-400">
                        — histórico (sin cuenta en este sistema)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-400">
                    {formatFecha(f.created_at)}
                  </td>
                  <td className="sticky right-0 flex items-center justify-end gap-3 border-l border-slate-200 bg-white px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setQrAbierto({
                          id_certificado: f.id_certificado,
                          prefijo: f.prefijo,
                          numero_serie: f.numero_serie,
                        })
                      }
                      className="text-xs font-medium text-slate-500 hover:underline"
                    >
                      QR
                    </button>
                    <Link
                      href={urlEditarConVolver(f.id_certificado)}
                      className="text-xs font-medium text-[#0d1b42] hover:underline"
                    >
                      Editar
                    </Link>
                  </td>
                </tr>
              );
            })}
            {visibles < filtradas.length && (
              <tr aria-hidden>
                <td colSpan={numColumnas} className="p-0">
                  <div ref={sentinelRef} className="h-1 w-full" />
                </td>
              </tr>
            )}
            {filtradas.length > 0 && (
              <tr>
                <td colSpan={numColumnas} className="px-4 py-2 text-xs text-slate-400">
                  {Math.min(visibles, filtradas.length)} de {filtradas.length} registro
                  {filtradas.length === 1 ? "" : "s"}
                  {filtradas.length !== filas.length && ` (filtrados de ${filas.length} en total)`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <QrModal certificado={qrAbierto} onClose={() => setQrAbierto(null)} />
    </div>
  );
}
