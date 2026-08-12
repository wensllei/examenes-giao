export function aprobadoHtml(params: {
  nombre: string;
  tituloExamen: string;
  certNombre: string | null;
  folio: string;
  fechaVigencia: string;
}) {
  const { nombre, tituloExamen, certNombre, folio, fechaVigencia } = params;

  const vigencia = new Date(fechaVigencia).toLocaleDateString("es-MX", {
    dateStyle: "long",
    timeZone: "America/Mexico_City",
  });

  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:24px 32px;border-bottom:1px solid #e2e8f0;">
                <img src="https://inaciep.mx/n_images/LOGO.png" alt="INACIEP" width="160" style="display:block;" />
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 4px;font-size:13px;font-weight:bold;color:#059669;text-transform:uppercase;letter-spacing:0.05em;">
                  ¡Felicidades!
                </p>
                <p style="margin:0 0 20px;font-size:15px;color:#334155;line-height:1.5;">
                  Hola ${nombre}, has aprobado${
                    certNombre ? ` la certificación <strong>${certNombre}</strong>` : ""
                  } (${tituloExamen}).
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0d1b42;border-radius:8px;margin-bottom:20px;">
                  <tr>
                    <td style="padding:20px;text-align:center;">
                      <p style="margin:0 0 4px;font-size:13px;color:#cbd5e1;text-transform:uppercase;letter-spacing:0.05em;">Folio de certificado</p>
                      <p style="margin:0;font-size:22px;color:#ffffff;font-weight:bold;letter-spacing:0.05em;">${folio}</p>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 4px;font-size:14px;color:#64748b;">Vigencia</p>
                <p style="margin:0 0 20px;font-size:15px;color:#0f172a;">Hasta el ${vigencia}</p>

                <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.5;">
                  Conserva este correo como comprobante. Si tienes dudas sobre tu
                  certificación, contacta al equipo de INACIEP.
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
