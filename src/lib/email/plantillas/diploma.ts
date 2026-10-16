const LOGO_TOP_COMPLIANCE = "https://topcompliance.org/assets/images/logos/tp_horizontal_negro.png";

export function diplomaHtml(params: {
  nombre: string;
  tituloCurso: string;
  descargaUrl: string;
}) {
  const { nombre, tituloCurso, descargaUrl } = params;

  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:24px 32px;border-bottom:1px solid #e2e8f0;">
                <img src="${LOGO_TOP_COMPLIANCE}" alt="Top Compliance" width="200" style="display:block;" />
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:15px;color:#0f172a;">Estimado(a) ${nombre},</p>
                <p style="margin:0 0 16px;font-size:15px;color:#334155;line-height:1.6;">
                  Nos complace informarle que su diploma por su participación en
                  el curso <strong>${tituloCurso}</strong> ya se encuentra
                  disponible para su descarga.
                </p>
                <p style="margin:0 0 24px;font-size:15px;color:#334155;line-height:1.6;">
                  Le agradecemos el interés y el compromiso mostrados a lo largo
                  del curso, y esperamos que los conocimientos adquiridos le
                  sean de utilidad en su desarrollo profesional.
                </p>

                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
                  <tr>
                    <td style="border-radius:8px;background-color:#0d1b42;">
                      <a href="${descargaUrl}" download style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">
                        Descargar diploma
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 20px;font-size:15px;color:#334155;line-height:1.6;">
                  Quedamos a sus órdenes para cualquier duda o comentario.
                </p>
                <p style="margin:0 0 24px;font-size:15px;color:#334155;line-height:1.6;">
                  Atentamente,<br />
                  Equipo de Top Compliance
                </p>

                <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.5;">
                  Si el botón no funciona, copie y pegue este enlace en su navegador:<br />
                  <span style="color:#64748b;">${descargaUrl}</span>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
