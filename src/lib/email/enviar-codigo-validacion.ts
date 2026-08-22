import { createTransporter } from "./transporter";
import { codigoValidacionHtml } from "./plantillas/codigo-validacion";

export async function enviarCodigoValidacion(params: { to: string; codigo: string }) {
  const transporter = createTransporter();
  const fromName = process.env.EMAIL_FROM_NAME ?? "INACIEP";
  const fromAddress = process.env.EMAIL_FROM_ADDRESS ?? process.env.SMTP_USER;

  await transporter.sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to: params.to,
    subject: "Tu código de verificación — Validador de certificados",
    html: codigoValidacionHtml({ codigo: params.codigo }),
  });
}
