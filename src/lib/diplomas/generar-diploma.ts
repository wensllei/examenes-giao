import { PDFDocument, rgb, type PDFFont, type PDFPage, type Color } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import fs from "node:fs";
import path from "node:path";

/** Rectángulo en puntos PDF (origen: esquina inferior izquierda de la página). */
export type CajaPdf = { x: number; y: number; ancho: number; alto: number };

let fuenteBytesCache: Buffer | null = null;
function cargarFuenteBytes(): Buffer {
  if (!fuenteBytesCache) {
    fuenteBytesCache = fs.readFileSync(
      path.join(process.cwd(), "public/fonts/eb-garamond.ttf")
    );
  }
  return fuenteBytesCache;
}

/**
 * Centra `texto` dentro de `caja`, reduciendo el tamaño de fuente si no
 * cabe a lo ancho. `heightAtSize`/offset por mitad es una aproximación
 * estándar (asume ascendente≈descendente) — suficiente para un diploma,
 * no necesita ser pixel-perfecto; si queda ligeramente descentrado se
 * ajusta la caja en el picker y se regenera.
 */
function dibujarTextoCentrado(
  page: PDFPage,
  font: PDFFont,
  texto: string,
  caja: CajaPdf,
  color: Color
) {
  const tamanoMax = Math.min(caja.alto * 0.7, 36);
  const padding = caja.ancho * 0.05;
  let size = tamanoMax;
  let anchoTexto = font.widthOfTextAtSize(texto, size);
  while (anchoTexto > caja.ancho - padding * 2 && size > 6) {
    size -= 1;
    anchoTexto = font.widthOfTextAtSize(texto, size);
  }

  const altoTexto = font.heightAtSize(size);
  const cx = caja.x + caja.ancho / 2;
  const cy = caja.y + caja.alto / 2;

  page.drawText(texto, {
    x: cx - anchoTexto / 2,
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
  pdfDoc.registerFontkit(fontkit);
  const font = await pdfDoc.embedFont(cargarFuenteBytes(), { subset: true });
  const page = pdfDoc.getPages()[0];
  const negro = rgb(0.06, 0.09, 0.16); // #0f172a, mismo tono que el resto del sistema

  dibujarTextoCentrado(page, font, nombre, cajaNombre, negro);

  if (cajaTitulo && tituloCurso) {
    dibujarTextoCentrado(page, font, tituloCurso, cajaTitulo, negro);
  }

  if (cajaFecha && fecha) {
    dibujarTextoCentrado(page, font, fecha, cajaFecha, negro);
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
 * sola vez al subir una plantilla nueva, para que el picker sepa la escala. */
export async function medirPaginaPdf(
  pdfBytes: Uint8Array
): Promise<{ ancho: number; alto: number }> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const page = pdfDoc.getPages()[0];
  return { ancho: page.getWidth(), alto: page.getHeight() };
}
