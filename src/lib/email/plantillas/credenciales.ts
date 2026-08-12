export function credencialesHtml(params: {
  nombre: string;
  tituloExamen: string;
  certNombre: string | null;
  fechaInicio: string;
  fechaFin: string;
  email: string;
  password: string;
  examLoginUrl: string;
  pixelUrl: string;
}) {
  const {
    nombre,
    tituloExamen,
    certNombre,
    fechaInicio,
    fechaFin,
    email,
    password,
    examLoginUrl,
    pixelUrl,
  } = params;

  // Gmail (y otros clientes) auto-detectan texto con forma de correo y lo
  // convierten en un link azul-subrayado con SU propio estilo, ignorando el
  // color blanco que le pusimos — rompe la caja oscura de credenciales (se
  // ve tal cual en el screenshot que mandó el usuario). Se inserta un
  // espacio de ancho cero (&#8203;) junto al "@" para que el patrón de
  // detección no lo reconozca como correo; visualmente no se nota nada.
  const emailSinAutolink = email.replace("@", "&#8203;@&#8203;");

  const opcionesFecha: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  };
  const rangoFechas = `${new Date(fechaInicio).toLocaleString("es-MX", opcionesFecha)} — ${new Date(
    fechaFin
  ).toLocaleString("es-MX", opcionesFecha)}`;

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
                <p style="margin:0 0 16px;font-size:15px;color:#0f172a;">Hola ${nombre},</p>
                <p style="margin:0 0 20px;font-size:15px;color:#334155;line-height:1.5;">
                  Ya tienes acceso a tu evaluación${certNombre ? ` de <strong>${certNombre}</strong>` : ""}:
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:8px;margin-bottom:20px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <p style="margin:0 0 4px;font-size:14px;color:#64748b;">Examen</p>
                      <p style="margin:0 0 12px;font-size:15px;font-weight:bold;color:#0f172a;">${tituloExamen}</p>
                      <p style="margin:0 0 4px;font-size:14px;color:#64748b;">Disponible</p>
                      <p style="margin:0;font-size:14px;color:#0f172a;">${rangoFechas}</p>
                    </td>
                  </tr>
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0d1b42;border-radius:8px;margin-bottom:24px;">
                  <tr>
                    <td style="padding:20px;text-align:center;">
                      <p style="margin:0 0 4px;font-size:13px;color:#cbd5e1;text-transform:uppercase;letter-spacing:0.05em;">Usuario</p>
                      <p style="margin:0 0 16px;font-size:16px;color:#ffffff;font-weight:bold;">${emailSinAutolink}</p>
                      <p style="margin:0 0 4px;font-size:13px;color:#cbd5e1;text-transform:uppercase;letter-spacing:0.05em;">Contraseña</p>
                      <p style="margin:0;font-size:20px;color:#ffffff;font-weight:bold;letter-spacing:0.05em;">${password}</p>
                    </td>
                  </tr>
                </table>

                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
                  <tr>
                    <td style="border-radius:8px;background-color:#0d1b42;">
                      <a href="${examLoginUrl}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">
                        Ir a la evaluación
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.5;">
                  Una vez que inicies el examen no lo cierres ni recargues el navegador — el
                  cronómetro no se detiene. Si tienes dudas, contacta al equipo de INACIEP.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
    <img src="${pixelUrl}" width="1" height="1" alt="" style="display:block;border:0;" />
  </body>
</html>`;
}
