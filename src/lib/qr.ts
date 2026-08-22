import QRCode from "qrcode";

/** PNG del QR de validación — tamaño por defecto 500x500 (lo que se imprime en el certificado físico). */
export async function generarQrPng(url: string, size = 500): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    width: size,
    margin: 2,
    type: "png",
  });
}

/** URL pública de validación para un certificado, dado su código UUID. */
export function urlValidacion(codigoValidacion: string): string {
  const appUrl =
    process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${appUrl}/validar/${codigoValidacion}`;
}
