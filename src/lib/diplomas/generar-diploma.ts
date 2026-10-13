import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type Color } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import fs from "node:fs";
import path from "node:path";
import type { FuenteId } from "./fuentes";

export type { FuenteId } from "./fuentes";
export { FUENTES } from "./fuentes";

export type Alineacion = "izquierda" | "centro" | "derecha";

/** Transformación de mayúsculas/minúsculas aplicada al texto justo antes de
 * dibujarlo — no cambia el dato guardado (nombre_impreso, el texto literal
 * de una caja, etc.), solo cómo se ve impreso en ESTA caja. */
export type Mayusculas = "normal" | "todo_mayusculas" | "capitalizado";

function aplicarMayusculas(texto: string, modo: Mayusculas | undefined): string {
  if (modo === "todo_mayusculas") return texto.toLocaleUpperCase("es");
  if (modo === "capitalizado") {
    return texto
      .toLocaleLowerCase("es")
      .replace(/\p{L}+/gu, (palabra) => palabra.charAt(0).toLocaleUpperCase("es") + palabra.slice(1));
  }
  return texto;
}

/** Rectángulo en puntos PDF (origen: esquina inferior izquierda de la
 * página). `alineacion` es horizontal — el texto siempre se centra
 * verticalmente dentro de la caja; por compatibilidad con cajas guardadas
 * antes de que existieran estos campos, ausentes = "centro" / autoajuste. */
export type CajaPdf = {
  x: number;
  y: number;
  ancho: number;
  alto: number;
  alineacion?: Alineacion;
  /** Tamaño de fuente en puntos — si no se da, se autoajusta a la altura de
   * la caja. Aun dado, se reduce igual si el texto no cabe a lo ancho. */
  tamanoFuente?: number;
  /** "normal" (ausente = normal) | "todo_mayusculas" | "capitalizado". */
  mayusculas?: Mayusculas;
};

/** Caja de texto libre — mismo shape que CajaPdf, pero con contenido literal
 * fijo (no ligado a datos del participante/curso), definido por el admin en
 * el picker (ej. "Firma del director", un lema institucional). */
export type CajaTexto = CajaPdf & { id: string; texto: string };

const ARCHIVO_POR_FUENTE: Partial<Record<FuenteId, string>> = {
  eb_garamond: "eb-garamond.ttf",
  montserrat: "montserrat.ttf",
};

const fuenteBytesCache = new Map<string, Buffer>();
function cargarFuenteBytes(archivo: string): Buffer {
  let bytes = fuenteBytesCache.get(archivo);
  if (!bytes) {
    bytes = fs.readFileSync(path.join(process.cwd(), "public/fonts", archivo));
    fuenteBytesCache.set(archivo, bytes);
  }
  return bytes;
}

// User-agent viejo: la API CSS2 de Google Fonts responde con .ttf directo
// (en vez de .woff2) a navegadores que no anuncian soporte woff2 — mismo
// truco ya usado para empaquetar Roboto Mono/EB Garamond/Montserrat en
// public/fonts, aplicado aquí en tiempo real porque la fuente no se conoce
// de antemano (la escribe el admin). Cache por familia: una plantilla con
// 300 participantes hace una sola descarga real, no 300.
const UA_VIEJO =
  "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/534.34 (KHTML, like Gecko) PhantomJS/1.9.7 Safari/534.34";
const fuenteGoogleBytesCache = new Map<string, Buffer>();

async function cargarFuenteGoogleBytes(familia: string): Promise<Buffer> {
  const clave = familia.trim().toLowerCase();
  const cacheada = fuenteGoogleBytesCache.get(clave);
  if (cacheada) return cacheada;

  const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(familia.trim())}&display=swap`;
  const cssResp = await fetch(cssUrl, { headers: { "User-Agent": UA_VIEJO } });
  if (!cssResp.ok) {
    throw new Error(`No se encontró la familia "${familia}" en Google Fonts.`);
  }
  const css = await cssResp.text();
  const match = css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/);
  if (!match) {
    throw new Error(`Google Fonts no devolvió un archivo .ttf para "${familia}".`);
  }

  const ttfResp = await fetch(match[1]);
  if (!ttfResp.ok) {
    throw new Error(`No se pudo descargar el archivo de la fuente "${familia}".`);
  }
  const bytes = Buffer.from(await ttfResp.arrayBuffer());
  fuenteGoogleBytesCache.set(clave, bytes);
  return bytes;
}

async function embedFuente(
  pdfDoc: PDFDocument,
  fuenteId: FuenteId | null | undefined,
  fuenteCustomNombre?: string | null
): Promise<PDFFont> {
  if (fuenteId === "helvetica") return pdfDoc.embedFont(StandardFonts.Helvetica);
  if (fuenteId === "times_roman") return pdfDoc.embedFont(StandardFonts.TimesRoman);

  pdfDoc.registerFontkit(fontkit);
  // subset:true tiene un bug real en pdf-lib — pierde glifos al recortar la
  // fuente (letras normales como n/s/l/i/u/b desaparecían del diploma,
  // aunque el texto extraído/copiado seguía viéndose correcto). Se
  // incrusta la fuente completa; el costo en tamaño (~100-400KB) es
  // irrelevante para un PDF de una sola página.
  if (fuenteId === "custom" && fuenteCustomNombre) {
    const bytes = await cargarFuenteGoogleBytes(fuenteCustomNombre);
    return pdfDoc.embedFont(bytes, { subset: false });
  }

  const archivo = ARCHIVO_POR_FUENTE[fuenteId ?? "eb_garamond"] ?? ARCHIVO_POR_FUENTE.eb_garamond!;
  return pdfDoc.embedFont(cargarFuenteBytes(archivo), { subset: false });
}

/**
 * Dibuja `texto` dentro de `caja`, reduciendo el tamaño de fuente si no
 * cabe a lo ancho. Verticalmente siempre centrado (`heightAtSize`/offset
 * por mitad — aproximación estándar, asume ascendente≈descendente);
 * horizontalmente según `caja.alineacion` (por defecto "centro").
 */
function dibujarTexto(page: PDFPage, font: PDFFont, textoOriginal: string, caja: CajaPdf, color: Color) {
  if (!textoOriginal.trim()) return;
  const texto = aplicarMayusculas(textoOriginal, caja.mayusculas);
  const tamanoMax = caja.tamanoFuente ?? Math.min(caja.alto * 0.7, 36);
  const padding = caja.ancho * 0.05;
  let size = tamanoMax;
  let anchoTexto = font.widthOfTextAtSize(texto, size);
  while (anchoTexto > caja.ancho - padding * 2 && size > 6) {
    size -= 1;
    anchoTexto = font.widthOfTextAtSize(texto, size);
  }

  const altoTexto = font.heightAtSize(size);
  const cy = caja.y + caja.alto / 2;

  let x: number;
  if (caja.alineacion === "izquierda") {
    x = caja.x + padding;
  } else if (caja.alineacion === "derecha") {
    x = caja.x + caja.ancho - padding - anchoTexto;
  } else {
    x = caja.x + caja.ancho / 2 - anchoTexto / 2;
  }

  page.drawText(texto, {
    x,
    y: cy - altoTexto / 2,
    size,
    font,
    color,
  });
}

/**
 * Genera el PDF final de un diploma: plantilla + nombre del participante
 * (obligatorio) + título del curso / fecha / QR (opcionales, solo si la
 * plantilla tiene esa caja configurada). No se persiste en ningún lado —
 * se genera al vuelo cada vez que se pide (mismo criterio que el QR de
 * certificados, que tampoco se guarda como archivo).
 */
export async function generarDiplomaPdf(params: {
  plantillaBytes: Uint8Array;
  fuente?: FuenteId | null;
  fuenteCustomNombre?: string | null;
  cajaNombre: CajaPdf;
  cajaTitulo?: CajaPdf | null;
  cajaFecha?: CajaPdf | null;
  cajaQr?: CajaPdf | null;
  cajasTexto?: CajaTexto[] | null;
  nombre: string;
  tituloCurso?: string | null;
  fecha?: string | null;
  qrPngBuffer?: Buffer | null;
}): Promise<Uint8Array> {
  const {
    plantillaBytes,
    fuente,
    fuenteCustomNombre,
    cajaNombre,
    cajaTitulo,
    cajaFecha,
    cajaQr,
    cajasTexto,
    nombre,
    tituloCurso,
    fecha,
    qrPngBuffer,
  } = params;

  const pdfDoc = await PDFDocument.load(plantillaBytes);
  const font = await embedFuente(pdfDoc, fuente, fuenteCustomNombre);
  const page = pdfDoc.getPages()[0];
  const negro = rgb(0.06, 0.09, 0.16); // #0f172a, mismo tono que el resto del sistema

  // NFC: algunos navegadores/teclados (ej. composición de acentos en Mac)
  // guardan "o" + tilde combinante por separado (NFD) en vez de "ó" ya
  // compuesta. Las fuentes estándar de pdf-lib (Helvetica/Times, WinAnsi)
  // no saben codificar el acento combinante suelto y truena "WinAnsi
  // cannot encode...". Normalizar a NFC lo compone antes de dibujar.
  dibujarTexto(page, font, nombre.normalize("NFC"), cajaNombre, negro);

  if (cajaTitulo && tituloCurso) {
    dibujarTexto(page, font, tituloCurso.normalize("NFC"), cajaTitulo, negro);
  }

  if (cajaFecha && fecha) {
    dibujarTexto(page, font, fecha.normalize("NFC"), cajaFecha, negro);
  }

  if (cajaQr && qrPngBuffer) {
    const qrImage = await pdfDoc.embedPng(qrPngBuffer);
    page.drawImage(qrImage, {
      x: cajaQr.x,
      y: cajaQr.y,
      width: cajaQr.ancho,
      height: cajaQr.alto,
    });
  }

  // Cajas de texto libre — contenido literal fijo por plantilla, igual en
  // todos los diplomas que salgan de ella (no viene del participante/curso).
  for (const caja of cajasTexto ?? []) {
    dibujarTexto(page, font, caja.texto.normalize("NFC"), caja, negro);
  }

  return pdfDoc.save();
}

/** Lee ancho/alto (en puntos) de la primera página de un PDF — se usa una
 * sola vez al subir una plantilla nueva, para que el picker sepa la escala.
 * También sirve para plantillas horizontales: no asume portrait, solo lee
 * las dimensiones reales de la página. */
export async function medirPaginaPdf(
  pdfBytes: Uint8Array
): Promise<{ ancho: number; alto: number }> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const page = pdfDoc.getPages()[0];
  return { ancho: page.getWidth(), alto: page.getHeight() };
}
