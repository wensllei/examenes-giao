"use client";

import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/toast/toast-context";
import { guardarCajasPlantilla } from "../../actions";
import { FUENTES, type FuenteId } from "@/lib/diplomas/fuentes";
import type { CajaPdf, CajaTexto, Alineacion, Mayusculas } from "@/lib/diplomas/generar-diploma";
import { listarParticipantesCurso } from "../../../[id]/actions";

const ALINEACION_TOOLTIP: Record<Alineacion, string> = {
  izquierda: "Alinear a la izquierda",
  centro: "Centrar",
  derecha: "Alinear a la derecha",
  justificado: "Justificar (estira el texto a todo el ancho de la caja)",
};

const MAYUSCULAS_LETRA: Record<Mayusculas, string> = {
  normal: "N",
  todo_mayusculas: "M",
  todo_minusculas: "m",
  capitalizado: "C",
};

const MAYUSCULAS_TOOLTIP: Record<Mayusculas, string> = {
  normal: "Normal",
  todo_mayusculas: "MAYÚSCULAS",
  todo_minusculas: "minúsculas",
  capitalizado: "Capitalizado",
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

/** Color compartido por todas las cajas de texto libre — distinto de los
 * 4 campos fijos. */
const COLOR_TEXTO_LIBRE = "#6d28d9";

/** Texto de muestra dentro de cada caja fija — nombre genérico para probar
 * el posicionamiento sin tener que abrir la vista previa del PDF cada vez.
 * Es una aproximación (fuente del navegador, no la del PDF): sirve para
 * ubicar, no para ver el resultado pixel-perfecto — para eso está
 * "Guardar y ver vista previa". Las cajas de texto libre, en cambio, sí
 * muestran su contenido real (es literal, no hay nada que aproximar). */
const TEXTO_MUESTRA: Record<Exclude<Campo, "qr">, string> = {
  nombre: "Juan Pérez López",
  titulo: "Título del curso de ejemplo",
  fecha: new Date().toLocaleDateString("es-MX", {
    dateStyle: "long",
    timeZone: "America/Mexico_City",
  }),
};

type Cajas = {
  nombre: CajaPdf | null;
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

function esCampoFijo(id: string): id is Campo {
  return (CAMPOS as string[]).includes(id);
}

function generarIdTexto(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `texto-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Icono de alineación estilo Word — 4 líneas horizontales de distinto
 * ancho, acomodadas según el tipo (izquierda/centro/derecha/justificado). */
function IconoAlineacion({ tipo }: { tipo: Alineacion }) {
  const filas: { x1: number; x2: number }[] =
    tipo === "izquierda"
      ? [
          { x1: 2, x2: 14 },
          { x1: 2, x2: 10 },
          { x1: 2, x2: 14 },
          { x1: 2, x2: 8 },
        ]
      : tipo === "derecha"
        ? [
            { x1: 4, x2: 16 },
            { x1: 8, x2: 16 },
            { x1: 4, x2: 16 },
            { x1: 10, x2: 16 },
          ]
        : tipo === "centro"
          ? [
              { x1: 2, x2: 16 },
              { x1: 5, x2: 13 },
              { x1: 3, x2: 15 },
              { x1: 6, x2: 12 },
            ]
          : [
              { x1: 2, x2: 16 },
              { x1: 2, x2: 16 },
              { x1: 2, x2: 16 },
              { x1: 2, x2: 12 },
            ];
  return (
    <svg viewBox="0 0 18 14" width="16" height="14" aria-hidden="true">
      {filas.map((f, i) => (
        <line
          key={i}
          x1={f.x1}
          x2={f.x2}
          y1={1.5 + i * 3.7}
          y2={1.5 + i * 3.7}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export function PlantillaPicker({
  idPlantilla,
  pdfUrl,
  anchoPt,
  altoPt,
  cajasIniciales,
  cajasTextoIniciales,
  fuenteInicial,
  fuenteCustomUrlInicial,
  cursosDisponibles,
}: {
  idPlantilla: number;
  pdfUrl: string;
  anchoPt: number;
  altoPt: number;
  cajasIniciales: Cajas;
  cajasTextoIniciales: CajaTexto[];
  fuenteInicial: FuenteId;
  fuenteCustomUrlInicial: string | null;
  cursosDisponibles: { id_curso: number; titulo: string }[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();

  const [escala, setEscala] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [campoActivo, setCampoActivo] = useState<string>("nombre");
  const [campoSeleccionado, setCampoSeleccionado] = useState<string | null>(null);
  const [cajas, setCajas] = useState<Cajas>(cajasIniciales);
  const [cajasTexto, setCajasTexto] = useState<CajaTexto[]>(cajasTextoIniciales);
  const [fuente, setFuente] = useState<FuenteId>(fuenteInicial);
  const [fuenteCustomUrl, setFuenteCustomUrl] = useState(fuenteCustomUrlInicial ?? "");
  const [estadoFuenteUrl, setEstadoFuenteUrl] = useState<
    "inactivo" | "cargando" | "ok" | "error"
  >("inactivo");
  const [errorFuenteUrl, setErrorFuenteUrl] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [clipboard, setClipboard] = useState<Clipboard | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; campo: string } | null>(null);
  const [menuAgregarAbierto, setMenuAgregarAbierto] = useState(false);
  const [pestanaIzquierda, setPestanaIzquierda] = useState<"editar" | "previsualizar">("editar");
  const [cajaTemporalPx, setCajaTemporalPx] = useState<CajaPx | null>(null);
  // Espejo del arrastre actual, SOLO con lo que el render necesita (campo/
  // modo/esquina) — arrastreRef sigue siendo la fuente de verdad para los
  // handlers de mouse (no dispara renders en cada pixel), pero leer un ref
  // directamente dentro del JSX dispara la regla react-hooks/refs; este
  // estado evita eso sin cambiar el comportamiento.
  const [arrastreVisual, setArrastreVisual] = useState<{
    campo: string;
    modo: ModoArrastre;
    esquina?: Esquina;
  } | null>(null);
  const arrastreRef = useRef<{
    modo: ModoArrastre;
    campo: string;
    esquina?: Esquina;
    inicioPuntero: { x: number; y: number };
    cajaOriginalPx: CajaPx;
  } | null>(null);
  // Documento/página de pdf.js ya cargados — se guardan para poder
  // re-renderizar a otra escala (zoom) sin volver a descargar el PDF.
  const paginaPdfRef = useRef<import("pdfjs-dist").PDFPageProxy | null>(null);
  const escalaBaseRef = useRef(1);

  // Valida en vivo la URL de fuente pegada (check verde/rojo), con debounce
  // para no pegarle al servidor en cada tecla — se cancela si el admin sigue
  // escribiendo o si cambia de tipografía antes de que responda.
  useEffect(() => {
    if (fuente !== "custom" || !fuenteCustomUrl.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza el indicador con el valor del input; no hay forma de evitarlo sin romper el debounce/cancelación de abajo
      setEstadoFuenteUrl("inactivo");
      setErrorFuenteUrl(null);
      return;
    }
    setEstadoFuenteUrl("cargando");
    setErrorFuenteUrl(null);
    const controlador = new AbortController();
    const temporizador = setTimeout(async () => {
      try {
        const resp = await fetch("/api/cursos/plantillas/validar-fuente", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: fuenteCustomUrl.trim() }),
          signal: controlador.signal,
        });
        const data = await resp.json();
        if (data.ok) {
          setEstadoFuenteUrl("ok");
        } else {
          setEstadoFuenteUrl("error");
          setErrorFuenteUrl(data.error ?? "No se pudo cargar la fuente.");
        }
      } catch (err) {
        if (controlador.signal.aborted) return;
        console.error("[validar fuente]", err);
        setEstadoFuenteUrl("error");
        setErrorFuenteUrl("No se pudo validar la fuente.");
      }
    }, 600);
    return () => {
      clearTimeout(temporizador);
      controlador.abort();
    };
  }, [fuente, fuenteCustomUrl]);

  // -- Vista previa con un participante real, sin salir del picker --
  const [idCursoPreview, setIdCursoPreview] = useState<number | null>(
    cursosDisponibles[0]?.id_curso ?? null
  );
  const [participantesPreview, setParticipantesPreview] = useState<
    { id_participante: number; nombre: string }[]
  >([]);
  const [idParticipantePreview, setIdParticipantePreview] = useState<number | null>(null);
  const [cargandoParticipantes, setCargandoParticipantes] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [actualizandoPreview, setActualizandoPreview] = useState(false);

  useEffect(() => {
    // idCursoPreview solo es null cuando ningún curso usa esta plantilla
    // todavía (sin selector que mostrar) — el estado ya arranca vacío en
    // ese caso, así que no hay nada que sincronizar.
    if (idCursoPreview == null) return;
    let cancelado = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- arranca el indicador de carga antes del fetch que sigue, mismo efecto
    setCargandoParticipantes(true);
    listarParticipantesCurso(idCursoPreview).then((lista) => {
      if (cancelado) return;
      setParticipantesPreview(lista);
      setIdParticipantePreview(lista[0]?.id_participante ?? null);
      setCargandoParticipantes(false);
    });
    return () => {
      cancelado = true;
    };
  }, [idCursoPreview]);

  // -- Lookups genéricos: tratan los 4 campos fijos y las cajas de texto
  // libre (un arreglo que crece/encoge) bajo la misma interfaz por id, para
  // no duplicar toda la lógica de dibujar/mover/redimensionar/eliminar. --
  function obtenerCaja(id: string): CajaPdf | null {
    if (esCampoFijo(id)) return cajas[id];
    return cajasTexto.find((c) => c.id === id) ?? null;
  }

  function listaIds(): string[] {
    return [...CAMPOS, ...cajasTexto.map((c) => c.id)];
  }

  function colorDe(id: string): string {
    return esCampoFijo(id) ? CAMPO_COLOR[id] : COLOR_TEXTO_LIBRE;
  }

  function etiquetaDe(id: string): string {
    if (esCampoFijo(id)) return CAMPO_LABEL[id];
    const texto = cajasTexto.find((c) => c.id === id)?.texto ?? "";
    if (!texto.trim()) return "Texto (vacío)";
    return texto.length > 22 ? `${texto.slice(0, 22)}…` : texto;
  }

  function actualizarCaja(id: string, caja: CajaPdf) {
    if (esCampoFijo(id)) {
      setCajas((prev) => ({ ...prev, [id]: caja }));
    } else {
      setCajasTexto((prev) => prev.map((c) => (c.id === id ? { ...c, ...caja } : c)));
    }
  }

  function quitarItem(id: string) {
    if (esCampoFijo(id)) {
      setCajas((prev) => ({ ...prev, [id]: null }));
    } else {
      setCajasTexto((prev) => prev.filter((c) => c.id !== id));
    }
  }

  /** Agrega uno de los 4 campos fijos con una geometría por defecto —
   * equivalente a "+ Caja de texto" pero para nombre/título/fecha/QR. */
  function agregarCampoFijo(campo: Campo) {
    const ancho = anchoPt * 0.5;
    const alto = Math.max(16, altoPt * 0.07);
    const presentes = CAMPOS.filter((c) => cajas[c]).length;
    const nueva: CajaPdf = {
      x: (anchoPt - ancho) / 2,
      y: altoPt * 0.5 - presentes * (alto + 8),
      ancho,
      alto,
      alineacion: "centro",
    };
    setCajas((prev) => ({ ...prev, [campo]: nueva }));
    setCampoActivo(campo);
    setCampoSeleccionado(campo);
  }

  function agregarCajaTexto() {
    const ancho = anchoPt * 0.4;
    const alto = Math.max(16, altoPt * 0.05);
    const nueva: CajaTexto = {
      id: generarIdTexto(),
      texto: "Texto nuevo",
      x: (anchoPt - ancho) / 2,
      y: altoPt * 0.25 - cajasTexto.length * (alto + 6),
      ancho,
      alto,
      alineacion: "centro",
    };
    setCajasTexto((prev) => [...prev, nueva]);
    setCampoActivo(nueva.id);
    setCampoSeleccionado(nueva.id);
  }

  function cambiarTextoLibre(id: string, texto: string) {
    setCajasTexto((prev) => prev.map((c) => (c.id === id ? { ...c, texto } : c)));
  }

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
  // escribiendo en un input/select/textarea — ahí Backspace debe borrar texto).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      if (!campoSeleccionado) return;
      const tag = (document.activeElement?.tagName ?? "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      quitarItem(campoSeleccionado);
      setCampoSeleccionado(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [campoSeleccionado]);

  // Cierra el menú contextual y el de "+ Agregar" al hacer clic en
  // cualquier otro lugar.
  useEffect(() => {
    function cerrar() {
      setMenu(null);
      setMenuAgregarAbierto(false);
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
      const cajaSel = obtenerCaja(campoSeleccionado);
      if (cajaSel) {
        const px = cajaPdfAPx(cajaSel, escala, altoPt);
        const esquina = esquinaEnPunto(p.x, p.y, px);
        if (esquina) {
          arrastreRef.current = { modo: "redimensionar", campo: campoSeleccionado, esquina, inicioPuntero: p, cajaOriginalPx: px };
          setArrastreVisual({ modo: "redimensionar", campo: campoSeleccionado, esquina });
          setCajaTemporalPx(px);
          return;
        }
        if (puntoEnCaja(p.x, p.y, px)) {
          arrastreRef.current = { modo: "mover", campo: campoSeleccionado, inicioPuntero: p, cajaOriginalPx: px };
          setArrastreVisual({ modo: "mover", campo: campoSeleccionado });
          setCajaTemporalPx(px);
          return;
        }
      }
    }

    // 2) ¿cae dentro de cualquier otra caja existente? -> seleccionarla y empezar a moverla.
    for (const id of listaIds()) {
      const caja = obtenerCaja(id);
      if (!caja) continue;
      const px = cajaPdfAPx(caja, escala, altoPt);
      if (puntoEnCaja(p.x, p.y, px)) {
        setCampoSeleccionado(id);
        setCampoActivo(id);
        arrastreRef.current = { modo: "mover", campo: id, inicioPuntero: p, cajaOriginalPx: px };
        setArrastreVisual({ modo: "mover", campo: id });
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
    setArrastreVisual({ modo: "dibujar", campo: campoActivo });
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
    setArrastreVisual(null);
    if (!arrastre || !cajaTemporalPx) {
      setCajaTemporalPx(null);
      return;
    }
    if (arrastre.modo === "dibujar" && (cajaTemporalPx.ancho < 6 || cajaTemporalPx.alto < 6)) {
      setCajaTemporalPx(null);
      return;
    }

    const previa = obtenerCaja(arrastre.campo);
    const cajaPdf: CajaPdf = {
      ...pxACajaPdf(cajaTemporalPx, escala, altoPt),
      alineacion: previa?.alineacion ?? "centro",
      tamanoFuente: previa?.tamanoFuente,
      mayusculas: previa?.mayusculas,
    };
    actualizarCaja(arrastre.campo, cajaPdf);
    if (arrastre.modo === "dibujar") setCampoSeleccionado(arrastre.campo);
    setCajaTemporalPx(null);
  }

  function cambiarAlineacion(alineacion: Alineacion) {
    const actual = obtenerCaja(campoActivo);
    if (!actual) return;
    actualizarCaja(campoActivo, { ...actual, alineacion });
  }

  function cambiarTamanoFuente(valor: string) {
    const actual = obtenerCaja(campoActivo);
    if (!actual) return;
    const n = valor === "" ? undefined : Number(valor);
    actualizarCaja(campoActivo, { ...actual, tamanoFuente: n });
  }

  function cambiarMayusculas(mayusculas: Mayusculas) {
    const actual = obtenerCaja(campoActivo);
    if (!actual) return;
    actualizarCaja(campoActivo, { ...actual, mayusculas });
  }

  function alternarEstilo(estilo: "negrita" | "cursiva" | "subrayado") {
    const actual = obtenerCaja(campoActivo);
    if (!actual) return;
    actualizarCaja(campoActivo, { ...actual, [estilo]: !actual[estilo] });
  }

  function copiarCaja(id: string) {
    const c = obtenerCaja(id);
    if (!c) return;
    setClipboard({ ancho: c.ancho, alto: c.alto, alineacion: c.alineacion, tamanoFuente: c.tamanoFuente });
    showToast("success", "Caja copiada — usa \"Pegar\" en otro campo para aplicar el mismo tamaño.");
  }

  function cortarCaja(id: string) {
    copiarCaja(id);
    quitarItem(id);
    if (campoSeleccionado === id) setCampoSeleccionado(null);
  }

  function pegarEnCaja(id: string) {
    if (!clipboard) return;
    const actual = obtenerCaja(id);
    const base = actual ?? {
      x: (anchoPt - clipboard.ancho) / 2,
      y: (altoPt - clipboard.alto) / 2,
      ancho: clipboard.ancho,
      alto: clipboard.alto,
    };
    actualizarCaja(id, {
      ...base,
      ancho: clipboard.ancho,
      alto: clipboard.alto,
      alineacion: clipboard.alineacion,
      tamanoFuente: clipboard.tamanoFuente,
    });
    setCampoActivo(id);
    setCampoSeleccionado(id);
  }

  /** Guarda las cajas actuales — lo usan tanto el botón "Guardar" como las
   * dos formas de previsualizar (con datos de relleno o con un participante
   * real), porque ambas necesitan que lo que se ve en pantalla ya esté
   * persistido antes de pedirle al servidor que arme el PDF. */
  async function guardarSilencioso(): Promise<boolean> {
    if (fuente === "custom" && !fuenteCustomUrl.trim()) {
      showToast("error", "Pega la URL de la fuente.");
      return false;
    }
    const r = await guardarCajasPlantilla(idPlantilla, {
      caja_nombre: cajas.nombre,
      caja_titulo: cajas.titulo,
      caja_fecha: cajas.fecha,
      caja_qr: cajas.qr,
      cajas_texto: cajasTexto,
      fuente,
      fuente_custom_nombre: null,
      fuente_custom_url: fuente === "custom" ? fuenteCustomUrl.trim() || null : null,
    });
    if (!r.ok) {
      showToast("error", r.error ?? "No se pudo guardar.");
      return false;
    }
    return true;
  }

  async function guardar() {
    setGuardando(true);
    const ok = await guardarSilencioso();
    setGuardando(false);
    if (!ok) return;
    showToast("success", "Cajas guardadas.");
  }

  async function actualizarVistaPreviaParticipante() {
    if (idCursoPreview == null || idParticipantePreview == null) return;
    setActualizandoPreview(true);
    const ok = await guardarSilencioso();
    setActualizandoPreview(false);
    if (!ok) return;
    // ?t= rompe la caché del navegador — si no, un segundo ajuste con el
    // mismo participante mostraría el PDF viejo dentro del iframe.
    setPreviewUrl(
      `/api/cursos/${idCursoPreview}/participantes/${idParticipantePreview}/preview?t=${Date.now()}`
    );
  }

  const cajaActivaActual = obtenerCaja(campoActivo);
  const activaEsTextoLibre = !esCampoFijo(campoActivo);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-4">

      <div className="flex gap-1 self-start rounded-lg border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setPestanaIzquierda("editar")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
            pestanaIzquierda === "editar"
              ? "bg-white text-[#0d1b42] shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Editar diploma
        </button>
        <button
          type="button"
          onClick={() => setPestanaIzquierda("previsualizar")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
            pestanaIzquierda === "previsualizar"
              ? "bg-white text-[#0d1b42] shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Vista previa
        </button>
      </div>

      {pestanaIzquierda === "editar" && (
      <>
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
            {listaIds().map((id) => {
              const enArrastre = arrastreVisual?.campo === id && cajaTemporalPx;
              const caja = obtenerCaja(id);
              if (!caja && !enArrastre) return null;
              const px = enArrastre ? cajaTemporalPx! : cajaPdfAPx(caja!, escala, altoPt);
              const seleccionada = campoSeleccionado === id;
              const color = colorDe(id);
              const fijo = esCampoFijo(id);

              // Aproxima el tamaño de letra que usaría el PDF (mismo cálculo
              // que el autoajuste del servidor si no hay tamaño fijado),
              // convertido de puntos PDF a px del canvas con la escala.
              const cajaParaEstilo: Partial<CajaPdf> = caja ?? {};
              const tamanoPt = cajaParaEstilo.tamanoFuente ?? Math.min(px.alto * 0.7, 36);
              const tamanoPx = Math.max(8, tamanoPt * escala);
              const justify =
                cajaParaEstilo.alineacion === "izquierda" || cajaParaEstilo.alineacion === "justificado"
                  ? "flex-start"
                  : cajaParaEstilo.alineacion === "derecha"
                    ? "flex-end"
                    : "center";

              const textoMostrado = fijo
                ? id === "qr"
                  ? null
                  : TEXTO_MUESTRA[id as Exclude<Campo, "qr">]
                : cajasTexto.find((c) => c.id === id)?.texto || "";

              return (
                <div
                  key={id}
                  className="absolute flex items-center overflow-hidden whitespace-nowrap border-2 px-1"
                  style={{
                    left: px.x,
                    top: px.y,
                    width: px.ancho,
                    height: px.alto,
                    borderColor: color,
                    backgroundColor: `${color}22`,
                    justifyContent: justify,
                    cursor: seleccionada ? "move" : "pointer",
                  }}
                  title={fijo ? CAMPO_LABEL[id as Campo] : etiquetaDe(id)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!obtenerCaja(id)) return;
                    setCampoSeleccionado(id);
                    setCampoActivo(id);
                    setMenu({ x: e.clientX, y: e.clientY, campo: id });
                  }}
                >
                  {id === "qr" ? (
                    <span
                      className="flex h-full w-full items-center justify-center text-[9px] font-semibold"
                      style={{ color }}
                    >
                      QR
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: tamanoPx,
                        color,
                        lineHeight: 1,
                        fontWeight: cajaParaEstilo.negrita ? 700 : 400,
                        fontStyle: cajaParaEstilo.cursiva ? "italic" : "normal",
                        textDecoration: cajaParaEstilo.subrayado ? "underline" : "none",
                      }}
                    >
                      {textoMostrado}
                    </span>
                  )}
                  <span className="absolute -top-4 left-0 text-[9px] font-semibold" style={{ color }}>
                    {fijo ? CAMPO_LABEL[id as Campo] : "Texto"}
                  </span>
                  {seleccionada &&
                    !enArrastre &&
                    (["nw", "ne", "sw", "se"] as Esquina[]).map((esquina) => (
                      <div
                        key={esquina}
                        className="absolute h-2.5 w-2.5 rounded-full border border-white"
                        style={{
                          backgroundColor: color,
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
              const arrastre = arrastreVisual;
              const campoMostrar = arrastre?.campo ?? campoSeleccionado;
              if (!campoMostrar) return null;
              const enEsteArrastre = arrastre?.campo === campoMostrar && cajaTemporalPx;
              const caja = obtenerCaja(campoMostrar);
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
                  style={{ left: bx + 8, top: by + 8, backgroundColor: colorDe(campoMostrar) }}
                >
                  {Math.round(px.ancho / escala)}x{Math.round(px.alto / escala)}
                </span>
              );
            })()}
          </div>
        )}
       </div>
      </div>

      <p className="text-xs text-slate-400">
        Haz clic y arrastra sobre un área vacía para dibujar una caja nueva
        para el campo activo. Haz clic sobre una caja ya dibujada para
        seleccionarla — luego arrástrala para moverla, o sus esquinas para
        redimensionarla. Con una caja seleccionada, Suprimir/Retroceso la
        elimina; clic derecho abre copiar/cortar/pegar/eliminar.
      </p>
      </>
      )}

      {pestanaIzquierda === "previsualizar" && (
        <div className="flex flex-col gap-3">
          {cursosDisponibles.length === 0 ? (
            <p className="text-sm text-slate-500">
              Ningún curso usa todavía esta plantilla — asígnala a un curso
              con participantes ya cargados para poder previsualizar con
              datos reales.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {cursosDisponibles.length > 1 && (
                  <select
                    value={idCursoPreview ?? ""}
                    onChange={(e) => setIdCursoPreview(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
                  >
                    {cursosDisponibles.map((c) => (
                      <option key={c.id_curso} value={c.id_curso}>
                        {c.titulo}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  value={idParticipantePreview ?? ""}
                  onChange={(e) => setIdParticipantePreview(Number(e.target.value))}
                  disabled={cargandoParticipantes || participantesPreview.length === 0}
                  className="min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20 disabled:cursor-not-allowed disabled:bg-slate-100"
                >
                  {cargandoParticipantes && <option>Cargando…</option>}
                  {!cargandoParticipantes && participantesPreview.length === 0 && (
                    <option>Este curso no tiene participantes todavía</option>
                  )}
                  {participantesPreview.map((p) => (
                    <option key={p.id_participante} value={p.id_participante}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={actualizandoPreview || idParticipantePreview == null}
                  onClick={actualizarVistaPreviaParticipante}
                  className="rounded-lg bg-[#0d1b42] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {actualizandoPreview ? "Generando…" : "Actualizar vista previa"}
                </button>
                {previewUrl && (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#0d1b42] hover:underline"
                  >
                    Abrir en pestaña nueva ↗
                  </a>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Guarda las cajas actuales y arma el PDF real de la persona
                elegida (sin crear ningún diploma todavía) — así puedes
                ajustar posiciones y volver a revisar cuantas veces quieras.
              </p>
              {previewUrl ? (
                <iframe
                  src={previewUrl}
                  title="Vista previa del diploma"
                  className="h-[75vh] w-full rounded-lg border border-slate-300 bg-white"
                />
              ) : (
                <div className="flex h-96 items-center justify-center rounded-lg border border-dashed border-slate-300 text-sm text-slate-400">
                  Aún no has generado una vista previa.
                </div>
              )}
            </>
          )}
        </div>
      )}
      </div>

      <div className="sticky top-4 flex w-[400px] flex-shrink-0 flex-col gap-4">

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="mb-2 text-sm font-semibold text-slate-800">Tipografía</p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            id="fuente-picker"
            value={fuente}
            onChange={(e) => setFuente(e.target.value as FuenteId)}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          >
            {FUENTES.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        {fuente === "custom" && (
          <div className="mt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label htmlFor="fuente-url" className="text-xs font-medium text-slate-700">
                URL de la fuente
              </label>
              <a
                href="https://fonts.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#0d1b42] hover:underline"
              >
                Buscar en fonts.google.com ↗
              </a>
            </div>
            <div className="relative">
              <input
                id="fuente-url"
                type="text"
                value={fuenteCustomUrl}
                onChange={(e) => setFuenteCustomUrl(e.target.value)}
                placeholder=".ttf directo o link css2 de Google Fonts"
                className="w-full rounded-lg border border-slate-300 py-1.5 pl-3 pr-9 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
                {estadoFuenteUrl === "cargando" && (
                  <span
                    title="Comprobando..."
                    className="block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#0d1b42]"
                  />
                )}
                {estadoFuenteUrl === "ok" && (
                  <span title="Fuente cargada correctamente" className="text-base font-bold text-emerald-600">
                    ✓
                  </span>
                )}
                {estadoFuenteUrl === "error" && (
                  <span title={errorFuenteUrl ?? "No se pudo cargar"} className="text-base font-bold text-red-600">
                    ✗
                  </span>
                )}
              </span>
            </div>
            {estadoFuenteUrl === "error" && errorFuenteUrl ? (
              <p className="text-xs text-red-600">{errorFuenteUrl}</p>
            ) : (
              <p className="text-xs text-slate-400">
                Un <code>.ttf</code> directo, o el link &quot;Get embed
                code&quot; de Google Fonts (una sola familia por link). Se
                descarga una vez por lote, no por diploma.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="mb-2 text-sm font-semibold text-slate-800">Cajas</p>
        <div className="flex flex-wrap items-center gap-1.5">
        {CAMPOS.filter((campo) => cajas[campo]).map((campo) => (
          <span
            key={campo}
            className="inline-flex items-center overflow-hidden rounded-full border text-xs font-medium"
            style={{
              borderColor: CAMPO_COLOR[campo],
              color: campoActivo === campo ? "#fff" : CAMPO_COLOR[campo],
              backgroundColor: campoActivo === campo ? CAMPO_COLOR[campo] : "transparent",
            }}
          >
            <button
              type="button"
              onClick={() => {
                setCampoActivo(campo);
                setCampoSeleccionado(campo);
              }}
              className="px-2.5 py-1"
            >
              {CAMPO_LABEL[campo]}
            </button>
            <button
              type="button"
              onClick={() => {
                quitarItem(campo);
                if (campoSeleccionado === campo) setCampoSeleccionado(null);
              }}
              title={`Quitar ${CAMPO_LABEL[campo]}`}
              className="px-1.5 py-1 opacity-70 hover:opacity-100"
            >
              ×
            </button>
          </span>
        ))}
        {cajasTexto.map((c) => (
          <span
            key={c.id}
            className="inline-flex items-center overflow-hidden rounded-full border text-xs font-medium"
            style={{
              borderColor: COLOR_TEXTO_LIBRE,
              color: campoActivo === c.id ? "#fff" : COLOR_TEXTO_LIBRE,
              backgroundColor: campoActivo === c.id ? COLOR_TEXTO_LIBRE : "transparent",
            }}
          >
            <button
              type="button"
              onClick={() => {
                setCampoActivo(c.id);
                setCampoSeleccionado(c.id);
              }}
              className="px-2.5 py-1"
            >
              {etiquetaDe(c.id)}
            </button>
            <button
              type="button"
              onClick={() => {
                quitarItem(c.id);
                if (campoSeleccionado === c.id) setCampoSeleccionado(null);
              }}
              title="Quitar esta caja de texto"
              className="px-1.5 py-1 opacity-70 hover:opacity-100"
            >
              ×
            </button>
          </span>
        ))}

        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuAgregarAbierto((v) => !v);
            }}
            title="Agregar caja"
            className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-slate-400 text-sm font-bold text-slate-500 transition hover:bg-slate-100"
          >
            +
          </button>
          {menuAgregarAbierto && (
            <div
              className="absolute left-0 top-7 z-20 w-56 rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              {CAMPOS.filter((campo) => !cajas[campo]).map((campo) => (
                <button
                  key={campo}
                  type="button"
                  onClick={() => {
                    agregarCampoFijo(campo);
                    setMenuAgregarAbierto(false);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-100"
                >
                  {CAMPO_LABEL[campo]}
                </button>
              ))}
              {CAMPOS.every((campo) => cajas[campo]) && (
                <p className="px-3 py-1.5 text-xs text-slate-400">Ya agregaste los 4 campos fijos.</p>
              )}
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  agregarCajaTexto();
                  setMenuAgregarAbierto(false);
                }}
                className="block w-full px-3 py-1.5 text-left hover:bg-slate-100"
                style={{ color: COLOR_TEXTO_LIBRE }}
              >
                + Caja de texto personalizada
              </button>
            </div>
          )}
        </div>
        </div>
      </div>

      {activaEsTextoLibre && (
        <label className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white p-4">
          <span className="text-sm font-semibold text-slate-800">Texto de esta caja</span>
          <input
            type="text"
            value={cajasTexto.find((c) => c.id === campoActivo)?.texto ?? ""}
            onChange={(e) => cambiarTextoLibre(campoActivo, e.target.value)}
            placeholder="Ej. Lic. María Ruiz — Directora General"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </label>
      )}

      {campoActivo !== "qr" && cajaActivaActual && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="col-span-2 flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-slate-700">Alineación:</p>
          {(["izquierda", "centro", "derecha", "justificado"] as Alineacion[]).map((a) => {
            const actual = (cajaActivaActual.alineacion ?? "centro") === a;
            return (
              <button
                key={a}
                type="button"
                onClick={() => cambiarAlineacion(a)}
                title={ALINEACION_TOOLTIP[a]}
                className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                  actual
                    ? "border-[#0d1b42] bg-[#0d1b42] text-white"
                    : "border-slate-300 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <IconoAlineacion tipo={a} />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="tamano-fuente" className="text-sm font-medium text-slate-700">
            Tamaño
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="tamano-fuente"
              type="number"
              min={6}
              max={72}
              placeholder="auto"
              value={cajaActivaActual.tamanoFuente ?? ""}
              onChange={(e) => cambiarTamanoFuente(e.target.value)}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
            <span className="text-xs text-slate-400">pt</span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-slate-700" title="Solo cambia cómo se ve impreso, no el dato guardado.">
            Texto
          </p>
          <div className="flex flex-wrap items-center gap-1">
          {(["normal", "todo_mayusculas", "todo_minusculas", "capitalizado"] as Mayusculas[]).map((m) => {
            const actual = (cajaActivaActual.mayusculas ?? "normal") === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => cambiarMayusculas(m)}
                title={MAYUSCULAS_TOOLTIP[m]}
                className={`flex h-7 w-7 items-center justify-center rounded-lg border text-sm font-bold transition ${
                  actual
                    ? "border-[#0d1b42] bg-[#0d1b42] text-white"
                    : "border-slate-300 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {MAYUSCULAS_LETRA[m]}
              </button>
            );
          })}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-slate-700" title="Se pueden combinar entre sí y con lo de arriba.">
            Estilo
          </p>
          <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => alternarEstilo("negrita")}
            title="Negrita"
            className={`flex h-7 w-7 items-center justify-center rounded-lg border text-sm font-bold transition ${
              cajaActivaActual.negrita
                ? "border-[#0d1b42] bg-[#0d1b42] text-white"
                : "border-slate-300 text-slate-600 hover:bg-slate-100"
            }`}
          >
            N
          </button>
          <button
            type="button"
            onClick={() => alternarEstilo("cursiva")}
            title="Cursiva"
            className={`flex h-7 w-7 items-center justify-center rounded-lg border text-sm italic transition ${
              cajaActivaActual.cursiva
                ? "border-[#0d1b42] bg-[#0d1b42] text-white"
                : "border-slate-300 text-slate-600 hover:bg-slate-100"
            }`}
          >
            K
          </button>
          <button
            type="button"
            onClick={() => alternarEstilo("subrayado")}
            title="Subrayado"
            className={`flex h-7 w-7 items-center justify-center rounded-lg border text-sm underline transition ${
              cajaActivaActual.subrayado
                ? "border-[#0d1b42] bg-[#0d1b42] text-white"
                : "border-slate-300 text-slate-600 hover:bg-slate-100"
            }`}
          >
            S
          </button>
          </div>
        </div>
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
            onClick={() => {
              cortarCaja(menu.campo);
              setMenu(null);
            }}
            className="block w-full px-4 py-1.5 text-left text-slate-700 hover:bg-slate-100"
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
            onClick={() => {
              quitarItem(menu.campo);
              if (campoSeleccionado === menu.campo) setCampoSeleccionado(null);
              setMenu(null);
            }}
            className="block w-full px-4 py-1.5 text-left text-red-600 hover:bg-red-50"
          >
            Eliminar caja
          </button>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={guardando}
          onClick={guardar}
          className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {guardando ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </div>
  );
}
