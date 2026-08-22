import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generarQrConCodigoPng, urlValidacion } from "@/lib/qr";

/** Sirve el PNG del QR (con el código de validación impreso debajo) de un
 * certificado — usado por el modal de vista previa y por el botón de
 * descarga individual. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const idCertificado = Number(id);

  const supabase = createAdminClient();
  const { data: certificado } = await supabase
    .from("certificados")
    .select("codigo_validacion")
    .eq("id_certificado", idCertificado)
    .single();

  if (!certificado) {
    return new Response("Certificado no encontrado.", { status: 404 });
  }

  const png = await generarQrConCodigoPng(
    urlValidacion(certificado.codigo_validacion),
    certificado.codigo_validacion
  );

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
