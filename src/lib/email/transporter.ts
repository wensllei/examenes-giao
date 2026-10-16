import nodemailer from "nodemailer";

/**
 * Transporte SMTP usando el correo propio de INACIEP (ya pagado, sin
 * límites de envío) — mismo enfoque que GIAO v8 (PHPMailer + SMTP del
 * dominio), solo que aquí con nodemailer.
 */
export function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;

  if (!host || !user || !pass) {
    throw new Error(
      "Faltan variables de entorno SMTP_HOST / SMTP_USER / SMTP_PASSWORD en .env.local"
    );
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // 465 = SSL directo; 587 = STARTTLS (secure: false)
    auth: { user, pass },
  });
}

/**
 * Transporte SMTP aparte para los correos de diploma — salen desde
 * no-reply@topcompliance.org, un dominio distinto al de INACIEP, así que
 * necesita su propia cuenta de correo/credenciales (no se puede mandar
 * "from" un dominio que el servidor SMTP de INACIEP no tiene autorizado:
 * la mayoría de los proveedores lo rechazan o lo marcan como spam por
 * fallar SPF/DKIM).
 */
export function createDiplomaTransporter() {
  const host = process.env.SMTP_DIPLOMAS_HOST;
  const port = Number(process.env.SMTP_DIPLOMAS_PORT ?? 465);
  const user = process.env.SMTP_DIPLOMAS_USER;
  const pass = process.env.SMTP_DIPLOMAS_PASSWORD;

  if (!host || !user || !pass) {
    throw new Error(
      "Faltan variables de entorno SMTP_DIPLOMAS_HOST / SMTP_DIPLOMAS_USER / SMTP_DIPLOMAS_PASSWORD en .env.local"
    );
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}
