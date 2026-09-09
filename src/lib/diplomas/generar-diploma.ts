import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type Color } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import fs from "node:fs";
import path from "node:path";
import type { FuenteId } from "./fuentes";

export type { FuenteId } from "./fuentes";
export { FUENTES } from "./fuentes";

export type Alineacion = "izquierda" | "centro" | "derecha";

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
};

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

async function embedFuente(pdfDoc: PDFDocument, fuenteId: FuenteId | null | undefined): Promise<PDFFont> {
  if (fuenteId === "helvetica") return pdfDoc.embedFont(StandardFonts.Helvetica);
  if (fuenteId === "times_roman") return pdfDoc.embedFont(StandardFonts.TimesRoman);

  const archivo = ARCHIVO_POR_FUENTE[fuenteId ?? "eb_garamond"] ?? ARCHIVO_POR_FUENTE.eb_garamond!;
  pdfDoc.registerFontkit(fontkit);
  // subset:true tiene un bug real en pdf-lib — pierde glifos al recortar la
  // fuente (letras normales como n/s/l/i/u/b desaparecían del diploma,
  // aunque el texto extraído/copiado seguía viéndose correcto). Se
  // incrusta la fuente completa; el costo en tamaño (~100-400KB) es
  // irrelevante para un PDF de una sola página.
  return pdfDoc.embedFont(cargarFuenteBytes(archivo), { subset: false });
}

/**
 * Dibuja `texto` dentro de `caja`, reduciendo el tamaño de fuente si no
 * cabe a lo ancho. Verticalmente siempre centrado (`heightAtSize`/offset
 * por mitad — aproximación estándar, asume ascendente≈descendente);
 * horizontalmente según `caja.alineacion` (por defecto "centro").
 */
function dibujarTexto(page: PDFPage, font: PDFFont, texto: string, caja: CajaPdf, color: Color) {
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
  cajaNombre: CajaPdf;
  cajaTitulo?: CajaPdf | null;
  cajaFecha?: CajaPdf | null;
  cajaQr?: CajaPdf | null;
  nombre: string;
  tituloCurso?: string | null;
  fecha?: string | null;
  qrPngBuffer?: Buffer | null;
}): Promise<Uint8Array> {
  const {
    plantillaBytes,
    fuente,
    cajaNombre,
    cajaTitulo,
    cajaFecha,
    cajaQr,
    nombre,
    tituloCurso,
    fecha,
    qrPngBuffer,
  } = params;

  const pdfDoc = await PDFDocument.load(plantillaBytes);
  const font = await embedFuente(pdfDoc, fuente);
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
