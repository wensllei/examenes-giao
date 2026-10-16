"use client";

import { useState } from "react";
import Link from "next/link";
import { AccionBoton } from "@/components/accion-boton";
import { useToast } from "@/components/toast/toast-context";
import { useConfirmDialog } from "@/components/confirm-dialog/confirm-dialog-context";
import {
  eliminarParticipanteCurso,
  eliminarParticipantesMasivo,
  generarDiplomasMasivo,
  eliminarDiploma,
  eliminarDiplomasMasivo,
  enviarDiplomasPorCorreo,
} from "./actions";

export type FilaParticipanteCurso = {
  id_participante: number;
  nombre: string;
  email: string;
  diploma: {
    codigo_diploma: string;
    emitido_en: string;
    codigo_validacion: string | null;
  } | null;
};

export function CursoParticipantesTable({
  idCurso,
  participantes,
  tienePlantilla,
}: {
  idCurso: number;
  participantes: FilaParticipanteCurso[];
  tienePlantilla: boolean;
}) {
  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set());
  const [generando, setGenerando] = useState(false);
  const [eliminandoMasivo, setEliminandoMasivo] = useState(false);
  const [eliminandoParticipantesMasivo, setEliminandoParticipantesMasivo] = useState(false);
  const [enviandoMasivo, setEnviandoMasivo] = useState(false);
  const [enviandoId, setEnviandoId] = useState<number | null>(null);
  const { showToast } = useToast();
  const { confirmar } = useConfirmDialog();

  function alternar(id: number) {
    setSeleccionados((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  const todosSeleccionados =
    participantes.length > 0 && participantes.every((p) => seleccionados.has(p.id_participante));

  function alternarTodos() {
    setSeleccionados(
      todosSeleccionados ? new Set() : new Set(participantes.map((p) => p.id_participante))
    );
  }

  async function generar() {
    if (seleccionados.size === 0) {
      showToast("error", "Selecciona al menos un participante.");
      return;
    }
    setGenerando(true);
    const r = await generarDiplomasMasivo(
      idCurso,
      Array.from(seleccionados),
      { success: true, message: null },
      new FormData()
    );
    setGenerando(false);
    showToast(r.success ? "success" : "error", r.message ?? "");
  }

  async function eliminarSeleccionados() {
    if (seleccionados.size === 0) {
      showToast("error", "Selecciona al menos un participante.");
      return;
    }
    const ok = await confirmar(
      `¿Eliminar los diplomas de ${seleccionados.size} participante(s) seleccionado(s)? Los que no tengan diploma generado se ignoran.`,
      { peligroso: true }
    );
    if (!ok) return;
    setEliminandoMasivo(true);
    const r = await eliminarDiplomasMasivo(
      idCurso,
      Array.from(seleccionados),
      { success: true, message: null },
      new FormData()
    );
    setEliminandoMasivo(false);
    showToast(r.success ? "success" : "error", r.message ?? "");
  }

  async function eliminarParticipantesSeleccionados() {
    if (seleccionados.size === 0) {
      showToast("error", "Selecciona al menos un participante.");
      return;
    }
    const ok = await confirmar(
      `¿Eliminar a ${seleccionados.size} participante(s) seleccionado(s)? Si tenían diploma generado, se borra también. Esta acción no se puede deshacer.`,
      { peligroso: true }
    );
    if (!ok) return;
    setEliminandoParticipantesMasivo(true);
    const r = await eliminarParticipantesMasivo(
      idCurso,
      Array.from(seleccionados),
      { success: true, message: null },
      new FormData()
    );
    setEliminandoParticipantesMasivo(false);
    setSeleccionados(new Set());
    showToast(r.success ? "success" : "error", r.message ?? "");
  }

  async function enviarSeleccionadosPorCorreo() {
    if (seleccionados.size === 0) {
      showToast("error", "Selecciona al menos un participante.");
      return;
    }
    const ok = await confirmar(
      `¿Enviar por correo el diploma a ${seleccionados.size} participante(s) seleccionado(s)? Los que no tengan diploma generado se omiten.`
    );
    if (!ok) return;
    setEnviandoMasivo(true);
    const r = await enviarDiplomasPorCorreo(
      idCurso,
      Array.from(seleccionados),
      { success: true, message: null },
      new FormData()
    );
    setEnviandoMasivo(false);
    showToast(r.success ? "success" : "error", r.message ?? "");
  }

  async function enviarUnoPorCorreo(idParticipante: number, nombre: string) {
    const ok = await confirmar(`¿Enviar el diploma de "${nombre}" por correo?`);
    if (!ok) return;
    setEnviandoId(idParticipante);
    const r = await enviarDiplomasPorCorreo(
      idCurso,
      [idParticipante],
      { success: true, message: null },
      new FormData()
    );
    setEnviandoId(null);
    showToast(r.success ? "success" : "error", r.message ?? "");
  }

  const urlZip = `/api/cursos/${idCurso}/diplomas/zip?ids=${Array.from(seleccionados).join(",")}`;

  return (
    <div className="flex flex-col gap-3">
      {!tienePlantilla && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Este curso no tiene una plantilla de diploma asignada —{" "}
          <Link href={`/admin/cursos/${idCurso}/editar`} className="font-medium underline">
            asígnale una
          </Link>{" "}
          antes de generar diplomas.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {tienePlantilla && participantes.length > 0 && (
          <a
            href={`/api/cursos/${idCurso}/participantes/${participantes[0].id_participante}/preview`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Vista previa (primer participante)
          </a>
        )}
        <button
          type="button"
          disabled={generando || !tienePlantilla || seleccionados.size === 0}
          onClick={generar}
          className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {generando
            ? "Generando…"
            : `Generar diplomas (${seleccionados.size} seleccionado${seleccionados.size === 1 ? "" : "s"})`}
        </button>
        {seleccionados.size > 0 && (
          <>
            <a
              href={urlZip}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Descargar PDFs (ZIP)
            </a>
            <button
              type="button"
              disabled={enviandoMasivo}
              onClick={enviarSeleccionadosPorCorreo}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {enviandoMasivo ? "Enviando…" : "Enviar por correo"}
            </button>
            <button
              type="button"
              disabled={eliminandoMasivo}
              onClick={eliminarSeleccionados}
              className="rounded-lg border border-red-300 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {eliminandoMasivo ? "Eliminando…" : "Eliminar diplomas seleccionados"}
            </button>
            <button
              type="button"
              disabled={eliminandoParticipantesMasivo}
              onClick={eliminarParticipantesSeleccionados}
              className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {eliminandoParticipantesMasivo
                ? "Eliminando…"
                : `Eliminar participantes (${seleccionados.size})`}
            </button>
          </>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">
                <input
                  type="checkbox"
                  checked={todosSeleccionados}
                  onChange={alternarTodos}
                  className="h-4 w-4 rounded border-slate-300"
                />
              </th>
              <th className="px-4 py-3 font-medium">Participante</th>
              <th className="px-4 py-3 font-medium">Diploma</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {participantes.map((p) => {
              const urlPdf = p.diploma
                ? `/api/cursos/${idCurso}/diplomas/${p.diploma.codigo_diploma}/pdf`
                : null;

              return (
                <tr key={p.id_participante}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={seleccionados.has(p.id_participante)}
                      onChange={() => alternar(p.id_participante)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{p.nombre}</div>
                    <div className="text-xs text-slate-400">{p.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    {urlPdf ? (
                      <div className="flex items-center gap-3">
                        <a
                          href={`${urlPdf}?ver=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-slate-600 hover:underline"
                        >
                          Ver
                        </a>
                        <a
                          href={urlPdf}
                          className="text-xs font-medium text-[#0d1b42] hover:underline"
                        >
                          Descargar PDF
                        </a>
                        <button
                          type="button"
                          disabled={enviandoId === p.id_participante}
                          onClick={() => enviarUnoPorCorreo(p.id_participante, p.nombre)}
                          className="text-xs font-medium text-slate-600 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {enviandoId === p.id_participante ? "Enviando…" : "Enviar por correo"}
                        </button>
                        <AccionBoton
                          action={eliminarDiploma.bind(null, idCurso, p.id_participante)}
                          label="Eliminar diploma"
                          pendingLabel="…"
                          className="text-xs font-medium text-red-600 hover:underline"
                          confirmMessage={`¿Eliminar el diploma de "${p.nombre}"? Se puede volver a generar cuando quieras.`}
                        />
                      </div>
                    ) : tienePlantilla ? (
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400">Sin generar</span>
                        <a
                          href={`/api/cursos/${idCurso}/participantes/${p.id_participante}/preview`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-slate-600 hover:underline"
                        >
                          Vista previa
                        </a>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Sin generar</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3 text-xs">
                      <AccionBoton
                        action={eliminarParticipanteCurso.bind(null, idCurso, p.id_participante)}
                        label="Eliminar participante"
                        pendingLabel="Eliminando…"
                        className="font-medium text-red-600 hover:underline"
                        confirmMessage={`¿Eliminar a "${p.nombre}"? Si tenía diploma generado, se borra también.`}
                      />
                    </div>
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
