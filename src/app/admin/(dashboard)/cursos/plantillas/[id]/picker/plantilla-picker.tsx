"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast/toast-context";
import { guardarCajasPlantilla } from "../../actions";
import { FUENTES, type FuenteId } from "@/lib/diplomas/fuentes";
import type { CajaPdf, Alineacion } from "@/lib/diplomas/generar-diploma";

const ALINEACION_LABEL: Record<Alineacion, string> = {
  izquierda: "Izquierda",
  centro: "Centro",
  derecha: "Derecha",
};

type Campo = "nombre" | "titulo" | "fecha" | "qr";

const CAMPO_LABEL: Record<Campo, string> = {
  nombre: "Nombre del participante",
  titulo: "Título del curso",
  fecha: "Fecha de emisión",
  qr: "QR de validación",
};

const CAMPO_COLOR: Record<Campo, string> = {
  nombre: "#0d1b42",
  titulo: "#0f766e",
  fecha: "#a16207",
  qr: "#7a1730",
};

/** Texto de muestra dentro de cada caja — nombre genérico para probar el
 * posicionamiento sin tener que abrir la vista previa del PDF cada vez.
 * Es una aproximación (fuente del navegador, no la del PDF): sirve para
 * ubicar, no para ver el resultado pixel-perfecto — para eso está
 * "Guardar y ver vista previa". */
const TEXTO_MUESTRA: Record<Exclude<Campo, "qr">, string> = {
  nombre: "Juan Pérez López",
  titulo: "Título del curso de ejemplo",
  fecha: new Date().toLocaleDateString("es-MX", {
    dateStyle: "long",
    timeZone: "America/Mexico_City",
  }),
};

type Cajas = {
  nombre: CajaPdf;
  titulo: CajaPdf | null;
  fecha: CajaPdf | null;
  qr: CajaPdf | null;
};

/** px del canvas -> puntos PDF (origen inferior izquierda). */
function pxACajaPdf(
  rectPx: { x: number; y: number; ancho: number; alto: number },
  escala: number,
  altoPt: number
): CajaPdf {
  return {
    x: rectPx.x / escala,
    y: altoPt - (rectPx.y + rectPx.alto) / escala,
    ancho: rectPx.ancho / escala,
    alto: rectPx.alto / escala,
  };
}

/** Puntos PDF -> px del canvas, para dibujar las cajas ya guardadas. */
function cajaPdfAPx(
  caja: CajaPdf,
  escala: number,
  altoPt: number
): { x: number; y: number; ancho: number; alto: number } {
  return {
    x: caja.x * escala,
    y: (altoPt - caja.y - caja.alto) * escala,
    ancho: caja.ancho * escala,
    alto: caja.alto * escala,
  };
}

export function PlantillaPicker({
  idPlantilla,
  pdfUrl,
  anchoPt,
  altoPt,
  cajasIniciales,
  fuenteInicial,
}: {
  idPlantilla: number;
  pdfUrl: string;
  anchoPt: number;
  altoPt: number;
  cajasIniciales: Cajas;
  fuenteInicial: FuenteId;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();
  const router = useRouter();

  const [escala, setEscala] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [campoActivo, setCampoActivo] = useState<Campo>("nombre");
  const [cajas, setCajas] = useState<Cajas>(cajasIniciales);
  const [fuente, setFuente] = useState<FuenteId>(fuenteInicial);
  const [guardando, setGuardando] = useState(false);
  const [dibujo, setDibujo] = useState<{ x: number; y: number; ancho: number; alto: number } | null>(
    null
  );
  const arrastreRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let cancelado = false;

    async function render() {
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";

        const pdf = await pdfjsLib.getDocument({ url: pdfUrl }).promise;
        const page = await pdf.getPage(1);

        // Ancho de despliegue fijo — cómodo en pantalla, y de ahí sale la
        // escala px/punto-PDF que se usa para convertir coordenadas.
        const anchoDeseado = Math.min(900, anchoPt * 1.3);
        const s = anchoDeseado / anchoPt;
        const viewport = page.getViewport({ scale: s });

        const canvas = canvasRef.current;
        if (!canvas || cancelado) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        if (cancelado) return;
        setEscala(s);
        setCargando(false);
      } catch (err) {
        console.error("[PlantillaPicker] render", err);
        if (!cancelado) {
          setErrorCarga(
            "No se pudo mostrar el PDF en pantalla. Puedes seguir usando 'Guardar' con las cajas ya definidas por texto, o revisar que el archivo sea un PDF válido."
          );
          setCargando(false);
        }
      }
    }

    render();
    return () => {
      cancelado = true;
    };
  }, [pdfUrl, anchoPt]);

  function onMouseDown(e: React.MouseEvent) {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    arrastreRef.current = { x, y };
    setDibujo({ x, y, ancho: 0, alto: 0 });
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!arrastreRef.current) return;
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const inicio = arrastreRef.current;
    setDibujo({
      x: Math.min(inicio.x, x),
      y: Math.min(inicio.y, y),
      ancho: Math.abs(x - inicio.x),
      alto: Math.abs(y - inicio.y),
    });
  }

  function onMouseUp() {
    if (!arrastreRef.current || !dibujo) {
      arrastreRef.current = null;
      return;
    }
    arrastreRef.current = null;
    if (dibujo.ancho < 6 || dibujo.alto < 6) {
      setDibujo(null);
      return;
    }
    // Conserva alineación/tamaño si ya había una caja en este campo
    // (redibujar no debería resetearlos cada vez).
    const previa = cajas[campoActivo];
    const cajaPdf: CajaPdf = {
      ...pxACajaPdf(dibujo, escala, altoPt),
      alineacion: previa?.alineacion ?? "centro",
      tamanoFuente: previa?.tamanoFuente,
    };
    setCajas((prev) => ({ ...prev, [campoActivo]: cajaPdf }));
    setDibujo(null);
  }

  function quitarCaja(campo: Exclude<Campo, "nombre">) {
    setCajas((prev) => ({ ...prev, [campo]: null }));
  }

  function cambiarAlineacion(alineacion: Alineacion) {
    setCajas((prev) => {
      const actual = prev[campoActivo];
      if (!actual) return prev;
      return { ...prev, [campoActivo]: { ...actual, alineacion } };
    });
  }

  function cambiarTamanoFuente(valor: string) {
    setCajas((prev) => {
      const actual = prev[campoActivo];
      if (!actual) return prev;
      const n = valor === "" ? undefined : Number(valor);
      return { ...prev, [campoActivo]: { ...actual, tamanoFuente: n } };
    });
  }

  async function guardar(previsualizar = false) {
    setGuardando(true);
    const r = await guardarCajasPlantilla(idPlantilla, {
      caja_nombre: cajas.nombre,
      caja_titulo: cajas.titulo,
      caja_fecha: cajas.fecha,
      caja_qr: cajas.qr,
      fuente,
    });
    setGuardando(false);
    if (!r.ok) {
      showToast("error", r.error ?? "No se pudo guardar.");
      return;
    }
    showToast("success", "Cajas guardadas.");
    if (previsualizar) {
      window.open(`/api/cursos/plantillas/${idPlantilla}/preview`, "_blank");
    } else {
      router.push("/admin/cursos/plantillas");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="fuente-picker" className="text-sm font-medium text-slate-700">
          Tipografía:
        </label>
        <select
          id="fuente-picker"
          value={fuente}
          onChange={(e) => setFuente(e.target.value as FuenteId)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        >
          {FUENTES.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium text-slate-700">Editando caja:</p>
        {(Object.keys(CAMPO_LABEL) as Campo[]).map((campo) => (
          <button
            key={campo}
            type="button"
            onClick={() => setCampoActivo(campo)}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
              campoActivo === campo
                ? "text-white"
                : "border-slate-300 text-slate-600 hover:bg-slate-100"
            }`}
            style={
              campoActivo === campo
                ? { backgroundColor: CAMPO_COLOR[campo], borderColor: CAMPO_COLOR[campo] }
                : undefined
            }
          >
            {CAMPO_LABEL[campo]}
            {campo !== "nombre" && cajas[campo] && " ✓"}
          </button>
        ))}
        {campoActivo !== "nombre" && cajas[campoActivo] && (
          <button
            type="button"
            onClick={() => quitarCaja(campoActivo)}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Quitar esta caja
          </button>
        )}
      </div>
      {campoActivo !== "qr" && cajas[campoActivo] && (
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-slate-700">Alineación del texto:</p>
          {(Object.keys(ALINEACION_LABEL) as Alineacion[]).map((a) => {
            const actual = (cajas[campoActivo]?.alineacion ?? "centro") === a;
            return (
              <button
                key={a}
                type="button"
                onClick={() => cambiarAlineacion(a)}
                className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                  actual
                    ? "border-[#0d1b42] bg-[#0d1b42] text-white"
                    : "border-slate-300 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {ALINEACION_LABEL[a]}
              </button>
            );
          })}
          <label htmlFor="tamano-fuente" className="ml-4 text-sm font-medium text-slate-700">
            Tamaño de letra:
          </label>
          <input
            id="tamano-fuente"
            type="number"
            min={6}
            max={72}
            placeholder="auto"
            value={cajas[campoActivo]?.tamanoFuente ?? ""}
            onChange={(e) => cambiarTamanoFuente(e.target.value)}
            className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
          <span className="text-xs text-slate-400">pt (vacío = automático)</span>
        </div>
      )}
      <p className="text-xs text-slate-400">
        Haz clic y arrastra sobre el PDF para dibujar dónde va &quot;{CAMPO_LABEL[campoActivo]}&quot;. Dentro de la caja, el texto se alinea como elijas arriba (siempre centrado verticalmente). El texto de muestra dentro de cada caja es una aproximación (la fuente del navegador no es igual a la del PDF) — usa &quot;Guardar y ver vista previa&quot; para el resultado exacto.
      </p>

      <div className="relative inline-block self-start rounded-lg border border-slate-300 bg-slate-100">
        {cargando && (
          <div className="flex h-96 w-[600px] items-center justify-center text-sm text-slate-400">
            Cargando PDF…
          </div>
        )}
        {errorCarga && <p className="max-w-md p-6 text-sm text-red-700">{errorCarga}</p>}
        <canvas ref={canvasRef} className={cargando || errorCarga ? "hidden" : "block"} />
        {!cargando && !errorCarga && (
          <div
            ref={overlayRef}
            className="absolute inset-0 cursor-crosshair"
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
          >
            {(Object.keys(CAMPO_LABEL) as Campo[]).map((campo) => {
              const caja = cajas[campo];
              if (!caja) return null;
              const px = cajaPdfAPx(caja, escala, altoPt);

              // Aproxima el tamaño de letra que usaría el PDF (mismo cálculo
              // que el autoajuste del servidor si no hay tamaño fijado),
              // convertido de puntos PDF a px del canvas con la escala.
              const tamanoPt = caja.tamanoFuente ?? Math.min(caja.alto * 0.7, 36);
              const tamanoPx = Math.max(8, tamanoPt * escala);
              const justify =
                caja.alineacion === "izquierda"
                  ? "flex-start"
                  : caja.alineacion === "derecha"
                    ? "flex-end"
                    : "center";

              return (
                <div
                  key={campo}
                  className="absolute flex items-center overflow-hidden whitespace-nowrap border-2 px-1"
                  style={{
                    left: px.x,
                    top: px.y,
                    width: px.ancho,
                    height: px.alto,
                    borderColor: CAMPO_COLOR[campo],
                    backgroundColor: `${CAMPO_COLOR[campo]}22`,
                    justifyContent: justify,
                  }}
                  title={CAMPO_LABEL[campo]}
                >
                  {campo === "qr" ? (
                    <span
                      className="flex h-full w-full items-center justify-center text-[9px] font-semibold"
                      style={{ color: CAMPO_COLOR.qr }}
                    >
                      QR
                    </span>
                  ) : (
                    <span
                      style={{ fontSize: tamanoPx, color: CAMPO_COLOR[campo], lineHeight: 1 }}
                    >
                      {TEXTO_MUESTRA[campo]}
                    </span>
                  )}
                  <span
                    className="absolute -top-4 left-0 text-[9px] font-semibold"
                    style={{ color: CAMPO_COLOR[campo] }}
                  >
                    {CAMPO_LABEL[campo]}
                  </span>
                </div>
              );
            })}
            {dibujo && (
              <div
                className="absolute border-2 border-dashed"
                style={{
                  left: dibujo.x,
                  top: dibujo.y,
                  width: dibujo.ancho,
                  height: dibujo.alto,
                  borderColor: CAMPO_COLOR[campoActivo],
                }}
              />
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={guardando}
          onClick={() => guardar(false)}
          className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {guardando ? "Guardando…" : "Guardar"}
        </button>
        <button
          type="button"
          disabled={guardando}
          onClick={() => guardar(true)}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Guardar y ver vista previa
        </button>
      </div>
    </div>
  );
}
