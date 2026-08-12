import { createTransporter } from "./transporter";
import { credencialesHtml } from "./plantillas/credenciales";

export async function enviarCredencialesExamen(params: {
  to: string;
  nombre: string;
  tituloExamen: string;
  certNombre: string | null;
  fechaInicio: string;
  fechaFin: string;
  idExam: number;
  idSesion: number;
  password: string;
}) {
  // APP_URL (sin prefijo NEXT_PUBLIC_ porque solo se usa en este código de
  // servidor) — se mantiene NEXT_PUBLIC_APP_URL como alterno por si quedó
  // configurada así en Vercel de una versión anterior.
  const appUrl =
    process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const examLoginUrl = `${appUrl}/examen/login?exam=${params.idExam}`;
  const pixelUrl = `${appUrl}/api/email/pixel/${params.idSesion}`;

  const transporter = createTransporter();

  const fromName = process.env.EMAIL_FROM_NAME ?? "INACIEP";
  const fromAddress = process.env.EMAIL_FROM_ADDRESS ?? process.env.SMTP_USER;

  await transporter.sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to: params.to,
    bcc: process.env.EMAIL_BCC || undefined,
    subject: `Acceso a tu evaluación — ${params.tituloExamen}`,
    html: credencialesHtml({
      nombre: params.nombre,
      tituloExamen: params.tituloExamen,
      certNombre: params.certNombre,
      fechaInicio: params.fechaInicio,
      fechaFin: params.fechaFin,
      email: params.to,
      password: params.password,
      examLoginUrl,
      pixelUrl,
    }),
  });
}
