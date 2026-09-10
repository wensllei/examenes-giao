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
const CAMPOS: Campo[] = ["nombre", "titulo", "fecha", "qr"];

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

type CajaPx = { x: number; y: number; ancho: number; alto: number };
type Esquina = "nw" | "ne" | "sw" | "se";
type ModoArrastre = "dibujar" | "mover" | "redimensionar";
type Clipboard = { ancho: number; alto: number; alineacion?: Alineacion; tamanoFuente?: number };

const TOLERANCIA_ESQUINA = 9;

/** px del canvas -> puntos PDF (origen inferior izquierda). */
function pxACajaPdf(rectPx: CajaPx, escala: number, altoPt: number): CajaPx {
  return {
    x: rectPx.x / escala,
    y: altoPt - (rectPx.y + rectPx.alto) / escala,
    ancho: rectPx.ancho / escala,
    alto: rectPx.alto / escala,
  };
}

/** Puntos PDF -> px del canvas. */
function cajaPdfAPx(caja: CajaPx, escala: number, altoPt: number): CajaPx {
  return {
    x: caja.x * escala,
    y: (altoPt - caja.y - caja.alto) * escala,
    ancho: caja.ancho * escala,
    alto: caja.alto * escala,
  };
}

function puntoEnCaja(x: number, y: number, caja: CajaPx): boolean {
  return x >= caja.x && x <= caja.x + caja.ancho && y >= caja.y && y <= caja.y + caja.alto;
}

function esquinaEnPunto(x: number, y: number, caja: CajaPx): Esquina | null {
  const cerca = (px: number, py: number) =>
    Math.abs(x - px) <= TOLERANCIA_ESQUINA && Math.abs(y - py) <= TOLERANCIA_ESQUINA;
  if (cerca(caja.x, caja.y)) return "nw";
  if (cerca(caja.x + caja.ancho, caja.y)) return "ne";
  if (cerca(caja.x, caja.y + caja.alto)) return "sw";
  if (cerca(caja.x + caja.ancho, caja.y + caja.alto)) return "se";
  return null;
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
  const [zoom, setZoom] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [campoActivo, setCampoActivo] = useState<Campo>("nombre");
  const [campoSeleccionado, setCampoSeleccionado] = useState<Campo | null>(null);
  const [cajas, setCajas] = useState<Cajas>(cajasIniciales);
  const [fuente, setFuente] = useState<FuenteId>(fuenteInicial);
  const [guardando, setGuardando] = useState(false);
  const [clipboard, setClipboard] = useState<Clipboard | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; campo: Campo } | null>(null);
  const [cajaTemporalPx, setCajaTemporalPx] = useState<CajaPx | null>(null);
  const arrastreRef = useRef<{
    modo: ModoArrastre;
    campo: Campo;
    esquina?: Esquina;
    inicioPuntero: { x: number; y: number };
    cajaOriginalPx: CajaPx;
  } | null>(null);
  // Documento/página de pdf.js ya cargados — se guardan para poder
  // re-renderizar a otra escala (zoom) sin volver a descargar el PDF.
  const paginaPdfRef = useRef<import("pdfjs-dist").PDFPageProxy | null>(null);
  const escalaBaseRef = useRef(1);

  /** Rasteriza la página al canvas con la escala dada (px por punto PDF). */
  async function dibujarPagina(scale: number) {
    const page = paginaPdfRef.current;
    const canvas = canvasRef.current;
    if (!page || !canvas) return;
    const viewport = page.getViewport({ scale });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    setEscala(scale);
  }

  useEffect(() => {
    let cancelado = false;

    async function cargar() {
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";

        const pdf = await pdfjsLib.getDocument({ url: pdfUrl }).promise;
        const page = await pdf.getPage(1);
        if (cancelado) return;
        paginaPdfRef.current = page;

        // Ancho de despliegue fijo — cómodo en pantalla, y de ahí sale la
        // escala px/punto-PDF base (100% de zoom) que se usa para convertir
        // coordenadas.
        const anchoDeseado = Math.min(900, anchoPt * 1.3);
        escalaBaseRef.current = anchoDeseado / anchoPt;

        await dibujarPagina(escalaBaseRef.current * zoom);
        if (cancelado) return;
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

    cargar();
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfUrl, anchoPt]);

  // Re-rasteriza al cambiar el zoom — no vuelve a descargar el PDF, solo
  // re-renderiza la página ya cargada a la nueva escala (se ve nítido en
  // vez de estirado, a diferencia de un CSS transform: scale).
  useEffect(() => {
    if (cargando || !paginaPdfRef.current) return;
    dibujarPagina(escalaBaseRef.current * zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

  function acercar() {
    setZoom((z) => Math.min(3, Math.round((z + 0.2) * 10) / 10));
  }
  function alejar() {
    setZoom((z) => Math.max(0.4, Math.round((z - 0.2) * 10) / 10));
  }

  // Suprimir/Retroceso elimina la caja seleccionada (si no se está
  // escribiendo en un input/select — ahí Backspace debe borrar texto).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      if (!campoSeleccionado || campoSeleccionado === "nombre") return;
      const tag = (document.activeElement?.tagName ?? "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      quitarCaja(campoSeleccionado);
      setCampoSeleccionado(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campoSeleccionado]);

  // Cierra el menú contextual al hacer clic en cualquier otro lugar.
  useEffect(() => {
    function cerrar() {
      setMenu(null);
    }
    window.addEventListener("click", cerrar);
    return () => window.removeEventListener("click", cerrar);
  }, []);

  function puntero(e: React.MouseEvent) {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return; // el clic derecho abre el menú contextual, no dibuja
    const p = puntero(e);
    if (!p) return;

    // 1) ¿cae en una esquina o dentro de la caja ya seleccionada? -> redimensionar/mover esa misma.
    if (campoSeleccionado) {
      const cajaSel = cajas[campoSeleccionado];
      if (cajaSel) {
        const px = cajaPdfAPx(cajaSel, escala, altoPt);
        const esquina = esquinaEnPunto(p.x, p.y, px);
        if (esquina) {
          arrastreRef.current = { modo: "redimensionar", campo: campoSeleccionado, esquina, inicioPuntero: p, cajaOriginalPx: px };
          setCajaTemporalPx(px);
          return;
        }
        if (puntoEnCaja(p.x, p.y, px)) {
          arrastreRef.current = { modo: "mover", campo: campoSeleccionado, inicioPuntero: p, cajaOriginalPx: px };
          setCajaTemporalPx(px);
          return;
        }
      }
    }

    // 2) ¿cae dentro de cualquier otra caja existente? -> seleccionarla y empezar a moverla.
    for (const campo of CAMPOS) {
      const caja = cajas[campo];
      if (!caja) continue;
      const px = cajaPdfAPx(caja, escala, altoPt);
      if (puntoEnCaja(p.x, p.y, px)) {
        setCampoSeleccionado(campo);
        setCampoActivo(campo);
        arrastreRef.current = { modo: "mover", campo, inicioPuntero: p, cajaOriginalPx: px };
        setCajaTemporalPx(px);
        return;
      }
    }

    // 3) área vacía -> deseleccionar y dibujar una caja nueva para el campo activo.
    setCampoSeleccionado(null);
    arrastreRef.current = {
      modo: "dibujar",
      campo: campoActivo,
      inicioPuntero: p,
      cajaOriginalPx: { x: p.x, y: p.y, ancho: 0, alto: 0 },
    };
    setCajaTemporalPx({ x: p.x, y: p.y, ancho: 0, alto: 0 });
  }

  function onMouseMove(e: React.MouseEvent) {
    const arrastre = arrastreRef.current;
    if (!arrastre) return;
    const p = puntero(e);
    if (!p) return;
    const dx = p.x - arrastre.inicioPuntero.x;
    const dy = p.y - arrastre.inicioPuntero.y;
    const o = arrastre.cajaOriginalPx;

    if (arrastre.modo === "dibujar") {
      setCajaTemporalPx({
        x: Math.min(arrastre.inicioPuntero.x, p.x),
        y: Math.min(arrastre.inicioPuntero.y, p.y),
        ancho: Math.abs(dx),
        alto: Math.abs(dy),
      });
      return;
    }

    if (arrastre.modo === "mover") {
      setCajaTemporalPx({ x: o.x + dx, y: o.y + dy, ancho: o.ancho, alto: o.alto });
      return;
    }

    // redimensionar — la esquina opuesta a la que se arrastra queda fija.
    const MIN = 15;
    let nx = o.x;
    let ny = o.y;
    let nw = o.ancho;
    let nh = o.alto;
    if (arrastre.esquina === "nw") {
      nx = o.x + dx;
      ny = o.y + dy;
      nw = o.ancho - dx;
      nh = o.alto - dy;
    } else if (arrastre.esquina === "ne") {
      ny = o.y + dy;
      nw = o.ancho + dx;
      nh = o.alto - dy;
    } else if (arrastre.esquina === "sw") {
      nx = o.x + dx;
      nw = o.ancho - dx;
      nh = o.alto + dy;
    } else {
      nw = o.ancho + dx;
      nh = o.alto + dy;
    }
    if (nw < MIN) {
      if (arrastre.esquina === "nw" || arrastre.esquina === "sw") nx = o.x + o.ancho - MIN;
      nw = MIN;
    }
    if (nh < MIN) {
      if (arrastre.esquina === "nw" || arrastre.esquina === "ne") ny = o.y + o.alto - MIN;
      nh = MIN;
    }
    setCajaTemporalPx({ x: nx, y: ny, ancho: nw, alto: nh });
  }

  function onMouseUp() {
    const arrastre = arrastreRef.current;
    arrastreRef.current = null;
    if (!arrastre || !cajaTemporalPx) {
      setCajaTemporalPx(null);
      return;
    }
    if (arrastre.modo === "dibujar" && (cajaTemporalPx.ancho < 6 || cajaTemporalPx.alto < 6)) {
      setCajaTemporalPx(null);
      return;
    }

    const previa = cajas[arrastre.campo];
    const cajaPdf: CajaPdf = {
      ...pxACajaPdf(cajaTemporalPx, escala, altoPt),
      alineacion: previa?.alineacion ?? "centro",
      tamanoFuente: previa?.tamanoFuente,
    };
    setCajas((prev) => ({ ...prev, [arrastre.campo]: cajaPdf }));
    if (arrastre.modo === "dibujar") setCampoSeleccionado(arrastre.campo);
    setCajaTemporalPx(null);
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

  function copiarCaja(campo: Campo) {
    const c = cajas[campo];
    if (!c) return;
    setClipboard({ ancho: c.ancho, alto: c.alto, alineacion: c.alineacion, tamanoFuente: c.tamanoFuente });
    showToast("success", "Caja copiada — usa \"Pegar\" en otro campo para aplicar el mismo tamaño.");
  }

  function cortarCaja(campo: Campo) {
    copiarCaja(campo);
    if (campo !== "nombre") {
      quitarCaja(campo);
      if (campoSeleccionado === campo) setCampoSeleccionado(null);
    }
  }

  function pegarEnCaja(campo: Campo) {
    if (!clipboard) return;
    setCajas((prev) => {
      const actual = prev[campo];
      const base = actual ?? {
        x: (anchoPt - clipboard.ancho) / 2,
        y: (altoPt - clipboard.alto) / 2,
        ancho: clipboard.ancho,
        alto: clipboard.alto,
      };
      return {
        ...prev,
        [campo]: {
          ...base,
          ancho: clipboard.ancho,
          alto: clipboard.alto,
          alineacion: clipboard.alineacion,
          tamanoFuente: clipboard.tamanoFuente,
        },
      };
    });
    setCampoActivo(campo);
    setCampoSeleccionado(campo);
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
        {CAMPOS.map((campo) => (
          <button
            key={campo}
            type="button"
            onClick={() => {
              setCampoActivo(campo);
              setCampoSeleccionado(cajas[campo] ? campo : null);
            }}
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
            onClick={() => {
              quitarCaja(campoActivo);
              setCampoSeleccionado(null);
            }}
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
        Haz clic y arrastra sobre un área vacía para dibujar una caja nueva
        para el campo activo. Haz clic sobre una caja ya dibujada para
        seleccionarla — luego arrástrala para moverla, o sus esquinas para
        redimensionarla. Con una caja seleccionada, Suprimir/Retroceso la
        elimina; clic derecho abre copiar/cortar/pegar/eliminar.
      </p>

      {!cargando && !errorCarga && (
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={alejar}
            disabled={zoom <= 0.4}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            −
          </button>
          <span className="w-12 text-center text-xs text-slate-500">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={acercar}
            disabled={zoom >= 3}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            +
          </button>
          {zoom !== 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="text-xs font-medium text-slate-400 hover:text-slate-600"
            >
              Restablecer
            </button>
          )}
        </div>
      )}

      <div className="max-h-[75vh] max-w-full self-start overflow-auto rounded-lg border border-slate-300 bg-slate-100">
       <div className="relative inline-block">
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
            className="absolute inset-0 cursor-crosshair select-none"
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
          >
            {CAMPOS.map((campo) => {
              const enArrastre = arrastreRef.current?.campo === campo && cajaTemporalPx;
              const caja = cajas[campo];
              if (!caja && !enArrastre) return null;
              const px = enArrastre ? cajaTemporalPx! : cajaPdfAPx(caja!, escala, altoPt);
              const seleccionada = campoSeleccionado === campo;

              // Aproxima el tamaño de letra que usaría el PDF (mismo cálculo
              // que el autoajuste del servidor si no hay tamaño fijado),
              // convertido de puntos PDF a px del canvas con la escala.
              const cajaParaEstilo = caja ?? { alineacion: undefined, tamanoFuente: undefined };
              const tamanoPt = cajaParaEstilo.tamanoFuente ?? Math.min(px.alto * 0.7, 36);
              const tamanoPx = Math.max(8, tamanoPt * escala);
              const justify =
                cajaParaEstilo.alineacion === "izquierda"
                  ? "flex-start"
                  : cajaParaEstilo.alineacion === "derecha"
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
                    cursor: seleccionada ? "move" : "pointer",
                  }}
                  title={CAMPO_LABEL[campo]}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!cajas[campo]) return;
                    setCampoSeleccionado(campo);
                    setCampoActivo(campo);
                    setMenu({ x: e.clientX, y: e.clientY, campo });
                  }}
                >
                  {campo === "qr" ? (
                    <span
                      className="flex h-full w-full items-center justify-center text-[9px] font-semibold"
                      style={{ color: CAMPO_COLOR.qr }}
                    >
                      QR
                    </span>
                  ) : (
                    <span style={{ fontSize: tamanoPx, color: CAMPO_COLOR[campo], lineHeight: 1 }}>
                      {TEXTO_MUESTRA[campo as Exclude<Campo, "qr">]}
                    </span>
                  )}
                  <span
                    className="absolute -top-4 left-0 text-[9px] font-semibold"
                    style={{ color: CAMPO_COLOR[campo] }}
                  >
                    {CAMPO_LABEL[campo]}
                  </span>
                  {seleccionada &&
                    !enArrastre &&
                    (["nw", "ne", "sw", "se"] as Esquina[]).map((esquina) => (
                      <div
                        key={esquina}
                        className="absolute h-2.5 w-2.5 rounded-full border border-white"
                        style={{
                          backgroundColor: CAMPO_COLOR[campo],
                          left: esquina === "nw" || esquina === "sw" ? -5 : undefined,
                          right: esquina === "ne" || esquina === "se" ? -5 : undefined,
                          top: esquina === "nw" || esquina === "ne" ? -5 : undefined,
                          bottom: esquina === "sw" || esquina === "se" ? -5 : undefined,
                          cursor:
                            esquina === "nw" || esquina === "se" ? "nwse-resize" : "nesw-resize",
                        }}
                      />
                    ))}
                </div>
              );
            })}
            {(() => {
              // Etiqueta de dimensiones — pegada a la esquina que se está
              // arrastrando al redimensionar; si solo está seleccionada
              // (sin arrastrar), se muestra junto a la esquina inferior
              // derecha por defecto.
              const arrastre = arrastreRef.current;
              const campoMostrar = arrastre?.campo ?? campoSeleccionado;
              if (!campoMostrar) return null;
              const enEsteArrastre = arrastre?.campo === campoMostrar && cajaTemporalPx;
              const caja = cajas[campoMostrar];
              if (!caja && !enEsteArrastre) return null;
              const px = enEsteArrastre ? cajaTemporalPx! : cajaPdfAPx(caja!, escala, altoPt);
              const esquina = arrastre?.modo === "redimensionar" ? arrastre.esquina : "se";

              let bx = px.x + px.ancho;
              let by = px.y + px.alto;
              if (esquina === "nw") {
                bx = px.x;
                by = px.y;
              } else if (esquina === "ne") {
                bx = px.x + px.ancho;
                by = px.y;
              } else if (esquina === "sw") {
                bx = px.x;
                by = px.y + px.alto;
              }

              return (
                <span
                  className="pointer-events-none absolute z-10 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold text-white shadow"
                  style={{ left: bx + 8, top: by + 8, backgroundColor: CAMPO_COLOR[campoMostrar] }}
                >
                  {Math.round(px.ancho / escala)}x{Math.round(px.alto / escala)}
                </span>
              );
            })()}
          </div>
        )}
       </div>
      </div>

      {menu && (
        <div
          className="fixed z-50 w-44 rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
          style={{ left: menu.x, top: menu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              copiarCaja(menu.campo);
              setMenu(null);
            }}
            className="block w-full px-4 py-1.5 text-left text-slate-700 hover:bg-slate-100"
          >
            Copiar
          </button>
          <button
            type="button"
            disabled={menu.campo === "nombre"}
            onClick={() => {
              cortarCaja(menu.campo);
              setMenu(null);
            }}
            className="block w-full px-4 py-1.5 text-left text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
          >
            Cortar
          </button>
          <button
            type="button"
            disabled={!clipboard}
            onClick={() => {
              pegarEnCaja(menu.campo);
              setMenu(null);
            }}
            className="block w-full px-4 py-1.5 text-left text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
          >
            Pegar
          </button>
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            disabled={menu.campo === "nombre"}
            onClick={() => {
              if (menu.campo !== "nombre") quitarCaja(menu.campo);
              if (campoSeleccionado === menu.campo) setCampoSeleccionado(null);
              setMenu(null);
            }}
            className="block w-full px-4 py-1.5 text-left text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
          >
            Eliminar caja
          </button>
        </div>
      )}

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
