"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { Tables } from "@/lib/supabase/database.types";
import { useFormToast } from "@/hooks/use-form-toast";
import { RichTextField } from "@/components/rich-text/rich-text-field";
import { ExamenPreview } from "./examen-preview";
import type { ExamenFormState } from "./actions";
import {
  isoAFechaYHoraMexico,
  combinarFechaYHora,
  opcionesHoraCada30Min,
} from "@/lib/fecha-mexico";

const initialState: ExamenFormState = { error: null };
const OPCIONES_HORA = opcionesHoraCada30Min();

type BancoOpcion = { id_banco: number; nombre: string; preguntasActivas: number };

export function ExamenForm({
  examen,
  certificaciones,
  bancos,
  poolTieneTextoLibre = false,
  action,
}: {
  examen?: Tables<"examenes">;
  certificaciones: Pick<Tables<"certificaciones">, "id_cert" | "nombre">[];
  /** Bancos disponibles para elegir, con su conteo de preguntas activas. */
  bancos: BancoOpcion[];
  poolTieneTextoLibre?: boolean;
  action: (prevState: ExamenFormState, formData: FormData) => Promise<ExamenFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  useFormToast(state);
  const isEdit = Boolean(examen);
  const [bancoSeleccionado, setBancoSeleccionado] = useState<number | "">(
    examen?.parent_banco ?? ""
  );
  const preguntasDisponibles =
    bancoSeleccionado !== ""
      ? (bancos.find((b) => b.id_banco === bancoSeleccionado)?.preguntasActivas ?? 0)
      : null;

  // Estado espejo solo para la vista previa — los campos siguen siendo
  // no controlados (defaultValue) para no complicar el submit del form.
  const [certSeleccionada, setCertSeleccionada] = useState<number | "">(
    examen?.parent_cert ?? ""
  );
  const [titulo, setTitulo] = useState(examen?.titulo ?? "");
  const fechaInicioInicial = isoAFechaYHoraMexico(examen?.fecha_inicio);
  const [fechaInicioFecha, setFechaInicioFecha] = useState(fechaInicioInicial.fecha);
  const [fechaInicioHora, setFechaInicioHora] = useState(
    fechaInicioInicial.hora || "00:00"
  );
  const fechaInicio = combinarFechaYHora(fechaInicioFecha, fechaInicioHora);
  const fechaFinInicial = isoAFechaYHoraMexico(examen?.fecha_fin);
  const [numPreguntas, setNumPreguntas] = useState(examen?.num_preguntas ?? 10);
  const [tiempoTotalMin, setTiempoTotalMin] = useState(examen?.tiempo_total_min ?? 60);
  const [puntajeMin, setPuntajeMin] = useState(examen?.puntaje_min ?? 70);
  const [certDescripcionHtml, setCertDescripcionHtml] = useState(
    examen?.cert_descripcion ?? ""
  );
  const [msgInicioHtml, setMsgInicioHtml] = useState(examen?.msg_inicio ?? "");
  const [imagenPreviewUrl, setImagenPreviewUrl] = useState<string | null>(
    examen?.imagen_url ?? null
  );

  function onImagenChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImagenPreviewUrl(String(reader.result));
    reader.readAsDataURL(file);
  }

  const certNombre =
    certificaciones.find((c) => c.id_cert === certSeleccionada)?.nombre ?? null;

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
    <form action={formAction} className="flex w-full max-w-2xl flex-col gap-4">
      {examen && <input type="hidden" name="id_exam" value={examen.id_exam} />}

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <p className="mb-3 text-sm font-medium text-slate-700">
          Certificado a emitir
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="cert_fecha_emision"
              className="text-sm font-medium text-slate-700"
            >
              Fecha de emisión
            </label>
            <input
              id="cert_fecha_emision"
              name="cert_fecha_emision"
              type="date"
              defaultValue={examen?.cert_fecha_emision ?? ""}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="cert_fecha_vigencia"
              className="text-sm font-medium text-slate-700"
            >
              Fecha de vencimiento
            </label>
            <input
              id="cert_fecha_vigencia"
              name="cert_fecha_vigencia"
              type="date"
              defaultValue={examen?.cert_fecha_vigencia ?? ""}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Los certificados se imprimen físicamente en lote. Si dejas esto
          vacío, cada certificado se emite con la fecha en que se aprueba al
          participante y vence 2 años después.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="imagen" className="text-sm font-medium text-slate-700">
          Imagen / pauta del curso
        </label>
        {examen?.imagen_url && (
          <div className="mb-1 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={examen.imagen_url}
              alt="Imagen actual del examen"
              className="h-16 w-28 rounded-lg border border-slate-200 object-cover"
            />
            <label className="flex items-center gap-2 text-xs text-slate-500">
              <input
                type="checkbox"
                name="quitar_imagen"
                onChange={(e) => setImagenPreviewUrl(e.target.checked ? null : examen.imagen_url)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Quitar imagen actual
            </label>
          </div>
        )}
        <input
          id="imagen"
          name="imagen"
          type="file"
          accept="image/*"
          onChange={onImagenChange}
          className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
        />
        <p className="text-xs text-slate-400">
          Se le muestra al participante antes de iniciar, para que confirme
          que el examen corresponde al curso que tomó.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="parent_cert" className="text-sm font-medium text-slate-700">
          Certificación *
        </label>
        <select
          id="parent_cert"
          name="parent_cert"
          required
          defaultValue={examen?.parent_cert ?? ""}
          onChange={(e) => setCertSeleccionada(Number(e.target.value))}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        >
          <option value="" disabled>
            Selecciona una certificación
          </option>
          {certificaciones.map((c) => (
            <option key={c.id_cert} value={c.id_cert}>
              {c.nombre}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-400">
          Determina el folio y prefijo del certificado que se emite al aprobar.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="parent_banco" className="text-sm font-medium text-slate-700">
          Banco de preguntas *
        </label>
        <select
          id="parent_banco"
          name="parent_banco"
          required
          defaultValue={examen?.parent_banco ?? ""}
          onChange={(e) => setBancoSeleccionado(Number(e.target.value))}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        >
          <option value="" disabled>
            Selecciona un banco de preguntas
          </option>
          {bancos.map((b) => (
            <option key={b.id_banco} value={b.id_banco}>
              {b.nombre} ({b.preguntasActivas} pregunta{b.preguntasActivas === 1 ? "" : "s"} activa
              {b.preguntasActivas === 1 ? "" : "s"})
            </option>
          ))}
        </select>
        {bancoSeleccionado !== "" && (
          <p
            className={`text-xs ${
              preguntasDisponibles === 0 ? "font-medium text-red-600" : "text-slate-400"
            }`}
          >
            {preguntasDisponibles === 0
              ? "Este banco no tiene preguntas activas todavía — cárgalas en Bancos de preguntas."
              : `De aquí sale el pool de preguntas que verán los participantes.`}
          </p>
        )}
        {bancos.length === 0 && (
          <p className="text-xs font-medium text-red-600">
            No hay bancos de preguntas creados todavía.{" "}
            <Link href="/admin/bancos/nuevo" className="underline">
              Crea uno primero
            </Link>
            .
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="titulo" className="text-sm font-medium text-slate-700">
          Título *
        </label>
        <input
          id="titulo"
          name="titulo"
          type="text"
          required
          defaultValue={examen?.titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Examen de certificación — Auditor Interno ISO 37001"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="fecha_inicio_fecha"
            className="text-sm font-medium text-slate-700"
          >
            Disponible desde *
          </label>
          <div className="flex gap-2">
            <input
              id="fecha_inicio_fecha"
              name="fecha_inicio_fecha"
              type="date"
              required
              defaultValue={fechaInicioInicial.fecha}
              onChange={(e) => setFechaInicioFecha(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
            <select
              id="fecha_inicio_hora"
              name="fecha_inicio_hora"
              required
              defaultValue={fechaInicioInicial.hora || "00:00"}
              onChange={(e) => setFechaInicioHora(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            >
              {OPCIONES_HORA.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="fecha_fin_fecha" className="text-sm font-medium text-slate-700">
            Disponible hasta *
          </label>
          <div className="flex gap-2">
            <input
              id="fecha_fin_fecha"
              name="fecha_fin_fecha"
              type="date"
              required
              defaultValue={fechaFinInicial.fecha}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
            <select
              id="fecha_fin_hora"
              name="fecha_fin_hora"
              required
              defaultValue={fechaFinInicial.hora || "23:30"}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            >
              {OPCIONES_HORA.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <p className="-mt-2 text-xs text-slate-400">
        Hora de Ciudad de México.
      </p>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="num_preguntas"
            className="text-sm font-medium text-slate-700"
          >
            # Preguntas *
          </label>
          <input
            id="num_preguntas"
            name="num_preguntas"
            type="number"
            min={1}
            required
            defaultValue={examen?.num_preguntas ?? 10}
            onChange={(e) => setNumPreguntas(Number(e.target.value) || 0)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="tiempo_total_min"
            className="text-sm font-medium text-slate-700"
          >
            Tiempo (min) *
          </label>
          <input
            id="tiempo_total_min"
            name="tiempo_total_min"
            type="number"
            min={1}
            required
            defaultValue={examen?.tiempo_total_min ?? 60}
            onChange={(e) => setTiempoTotalMin(Number(e.target.value) || 0)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="puntaje_min"
            className="text-sm font-medium text-slate-700"
          >
            Puntaje mín. (%) *
          </label>
          <input
            id="puntaje_min"
            name="puntaje_min"
            type="number"
            min={0}
            max={100}
            step="0.01"
            required
            defaultValue={examen?.puntaje_min ?? 70}
            onChange={(e) => setPuntajeMin(Number(e.target.value) || 0)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="intentos_max"
            className="text-sm font-medium text-slate-700"
          >
            Intentos máx. *
          </label>
          <input
            id="intentos_max"
            name="intentos_max"
            type="number"
            min={1}
            required
            defaultValue={examen?.intentos_max ?? 1}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="orden_preguntas"
            className="text-sm font-medium text-slate-700"
          >
            Orden de las preguntas
          </label>
          <select
            id="orden_preguntas"
            name="orden_preguntas"
            defaultValue={examen?.orden_preguntas ?? "aleatorio"}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          >
            <option value="aleatorio">Aleatorio (sorteadas al azar)</option>
            <option value="secuencial">Secuencial (mismo orden para todos)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">
            Calificación automática
          </span>
          <label
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
              poolTieneTextoLibre
                ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                : "cursor-pointer border-slate-300 text-slate-700"
            }`}
          >
            <input
              type="checkbox"
              name="auto_calificacion"
              disabled={poolTieneTextoLibre}
              defaultChecked={examen?.auto_calificacion ?? false}
              className="h-4 w-4 rounded border-slate-300"
            />
            Aprobar y certificar automático al terminar
          </label>
          <p className="text-xs text-slate-400">
            {poolTieneTextoLibre
              ? "Bloqueado: este examen tiene preguntas de texto libre, que requieren revisión manual en Resultados."
              : "Solo disponible si el pool no tiene preguntas de texto libre."}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="cert_descripcion"
          className="text-sm font-medium text-slate-700"
        >
          Descripción pública de la certificación
        </label>
        <RichTextField
          name="cert_descripcion"
          defaultValue={examen?.cert_descripcion}
          onHtmlChange={setCertDescripcionHtml}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="msg_inicio" className="text-sm font-medium text-slate-700">
          Mensaje de instrucciones (antes de iniciar)
        </label>
        <RichTextField
          name="msg_inicio"
          defaultValue={examen?.msg_inicio}
          onHtmlChange={setMsgInicioHtml}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="msg_fin" className="text-sm font-medium text-slate-700">
          Mensaje final (al terminar)
        </label>
        <RichTextField name="msg_fin" defaultValue={examen?.msg_fin} />
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="mt-2 flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[#0d1b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear examen"}
        </button>
        <Link
          href="/admin/examenes"
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>

    <div className="w-full lg:sticky lg:top-6 lg:w-[420px] lg:shrink-0">
      <ExamenPreview
        certNombre={certNombre}
        titulo={titulo}
        certDescripcion={certDescripcionHtml}
        imagenUrl={imagenPreviewUrl}
        numPreguntas={numPreguntas}
        tiempoTotalMin={tiempoTotalMin}
        puntajeMin={puntajeMin}
        msgInicio={msgInicioHtml}
        fechaInicio={fechaInicio}
      />
    </div>
    </div>
  );
}
