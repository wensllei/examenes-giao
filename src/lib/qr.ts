import QRCode from "qrcode";
import sharp from "sharp";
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

// El servidor (Vercel serverless) no tiene fuentes de sistema instaladas —
// sin esto, `font-family: monospace` no resuelve a nada y el renderer de
// SVG dibuja el glifo ".notdef" (los recuadros vacíos que se ven en vez de
// números). Por eso el texto va con la fuente incrustada en el propio SVG
// como base64, en vez de depender de que el sistema tenga alguna instalada.
const fuenteMonoBase64 = fs
  .readFileSync(path.join(process.cwd(), "public/fonts/roboto-mono.ttf"))
  .toString("base64");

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
  const textoSvg = `
    <svg width="${size}" height="${altoTexto}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>
          @font-face {
            font-family: "QRCodeMono";
            src: url(data:font/ttf;base64,${fuenteMonoBase64}) format("truetype");
          }
        </style>
      </defs>
      <rect width="100%" height="100%" fill="#ffffff" />
      <text
        x="50%"
        y="50%"
        text-anchor="middle"
        dominant-baseline="central"
        font-family="QRCodeMono"
        font-size="${tamanoFuente}"
        fill="#0f172a"
      >${codigo}</text>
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
