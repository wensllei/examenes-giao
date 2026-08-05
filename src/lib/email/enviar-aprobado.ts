import { createTransporter } from "./transporter";
import { aprobadoHtml } from "./plantillas/aprobado";

export async function enviarNotificacionAprobado(params: {
  to: string;
  nombre: string;
  tituloExamen: string;
  certNombre: string | null;
  folio: string;
  fechaVigencia: string;
}) {
  const transporter = createTransporter();
  const fromName = process.env.EMAIL_FROM_NAME ?? "INACIEP";
  const fromAddress = process.env.EMAIL_FROM_ADDRESS ?? process.env.SMTP_USER;

  await transporter.sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to: params.to,
    bcc: process.env.EMAIL_BCC || undefined,
    subject: `¡Aprobaste! — ${params.tituloExamen}`,
    html: aprobadoHtml({
      nombre: params.nombre,
      tituloExamen: params.tituloExamen,
      certNombre: params.certNombre,
      folio: params.folio,
      fechaVigencia: params.fechaVigencia,
    }),
  });
}
