export function codigoValidacionHtml(params: { codigo: string }) {
  const { codigo } = params;

  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:24px 32px;border-bottom:1px solid #e2e8f0;">
                <img src="https://inaciep.mx/n_images/LOGO.png" alt="INACIEP" width="160" style="display:block;" />
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 20px;font-size:15px;color:#334155;line-height:1.5;">
                  Alguien solicitó consultar los certificados asociados a este
                  correo en el validador de INACIEP/GIAO. Usa este código para
                  continuar:
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0d1b42;border-radius:8px;margin-bottom:20px;">
                  <tr>
                    <td style="padding:20px;text-align:center;">
                      <p style="margin:0;font-size:36px;color:#ffffff;font-weight:bold;letter-spacing:0.15em;">${codigo}</p>
                    </td>
                  </tr>
                </table>

                <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.5;">
                  Válido por 10 minutos. Si no solicitaste esto, ignora este
                  correo — nadie puede ver tus certificados sin este código.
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
