import QRCode from "qrcode";
import sharp from "sharp";
import * as opentype from "opentype.js";
import fs from "node:fs";
import path from "node:path";

/** PNG del QR de validación — tamaño por defecto 500x500 (lo que se imprime en el certificado físico). */
export async function generarQrPng(url: string, size = 500): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    width: size,
    margin: 2,
    type: "png",
  });
}

// El entorno serverless de Vercel no tiene fuentes de sistema ni fontconfig
// instalados. Un primer intento incrustando la fuente como base64 dentro de
// un <text> con @font-face seguía mostrando recuadros vacíos (.notdef) en
// producción — el renderer de SVG de sharp (librsvg) ahí no resuelve texto
// en absoluto, con o sin fuente embebida. La solución robusta es no pedirle
// a sharp que "dibuje texto": con opentype.js convertimos el código a
// trazos vectoriales (paths SVG) una sola vez aquí mismo, y sharp solo
// rasteriza esas formas — igual que dibuja el propio QR, sin depender de
// ningún sistema de fuentes del servidor.
let fuenteCache: opentype.Font | null = null;
function cargarFuente(): opentype.Font {
  if (!fuenteCache) {
    const buffer = fs.readFileSync(path.join(process.cwd(), "public/fonts/roboto-mono.ttf"));
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    fuenteCache = opentype.parse(arrayBuffer as ArrayBuffer);
  }
  return fuenteCache;
}

/** Trazos SVG (<path>) del texto dado, ya centrados dentro de un lienzo de `ancho`x`alto`. */
function textoComoPathSvg(texto: string, ancho: number, alto: number, tamanoFuente: number): string {
  const font = cargarFuente();
  const anchoTexto = font.getAdvanceWidth(texto, tamanoFuente);
  const x = (ancho - anchoTexto) / 2;

  const escala = tamanoFuente / font.unitsPerEm;
  const ascender = font.ascender * escala;
  const descender = font.descender * escala; // negativo
  const altoTexto = ascender - descender;
  const y = (alto - altoTexto) / 2 + ascender;

  return font.getPath(texto, x, y, tamanoFuente).toPathData(2);
}

/**
 * QR + el código de validación (UUID) impreso como texto DEBAJO, dentro de
 * la misma imagen — a propósito, para que el equipo de diseño no tenga que
 * escribirlo a mano al armar el certificado físico (ya bastante riesgo hay
 * de asignar el QR equivocado a la persona equivocada, agregar un UUID de
 * 36 caracteres a mano solo suma otra forma de equivocarse).
 */
export async function generarQrConCodigoPng(
  url: string,
  codigo: string,
  size = 500
): Promise<Buffer> {
  const qrPng = await generarQrPng(url, size);

  const altoTexto = Math.round(size * 0.1);
  const tamanoFuente = Math.round(size * 0.036);
  const pathData = textoComoPathSvg(codigo, size, altoTexto, tamanoFuente);

  const textoSvg = `
    <svg width="${size}" height="${altoTexto}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#ffffff" />
      <path d="${pathData}" fill="#0f172a" />
    </svg>
  `;
  const textoPng = await sharp(Buffer.from(textoSvg)).png().toBuffer();

  return sharp({
    create: {
      width: size,
      height: size + altoTexto,
      channels: 4,
      background: "#ffffff",
    },
  })
    .composite([
      { input: qrPng, top: 0, left: 0 },
      { input: textoPng, top: size, left: 0 },
    ])
    .png()
    .toBuffer();
}

/** URL pública de validación para un certificado, dado su código UUID. */
export function urlValidacion(codigoValidacion: string): string {
  const appUrl =
    process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${appUrl}/validar/${codigoValidacion}`;
}
