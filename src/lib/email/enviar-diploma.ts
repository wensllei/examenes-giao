import { createDiplomaTransporter } from "./transporter";
import { diplomaHtml } from "./plantillas/diploma";

export async function enviarDiplomaEmail(params: {
  to: string;
  nombre: string;
  tituloCurso: string;
  codigoDiploma: string;
}) {
  const appUrl =
    process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const descargaUrl = `${appUrl}/api/diplomas/${params.codigoDiploma}/pdf`;

  const transporter = createDiplomaTransporter();
  const fromName = process.env.DIPLOMA_EMAIL_FROM_NAME ?? "Top Compliance";
  const fromAddress = process.env.DIPLOMA_EMAIL_FROM_ADDRESS ?? "no-reply@topcompliance.org";

  await transporter.sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to: params.to,
    subject: `Su diploma ya está disponible — ${params.tituloCurso}`,
    html: diplomaHtml({
      nombre: params.nombre,
      tituloCurso: params.tituloCurso,
      descargaUrl,
    }),
  });
}
