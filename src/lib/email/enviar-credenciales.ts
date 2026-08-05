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
  password: string;
}) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const examLoginUrl = `${appUrl}/examen/login?exam=${params.idExam}`;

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
    }),
  });
}
