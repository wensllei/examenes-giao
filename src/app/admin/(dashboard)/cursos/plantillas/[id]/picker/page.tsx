import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { PlantillaPicker } from "./plantilla-picker";
import type { CajaPdf, CajaTexto, FuenteId } from "@/lib/diplomas/generar-diploma";

export default async function PickerPlantillaPage({
  params,
}: PageProps<"/admin/cursos/plantillas/[id]/picker">) {
  await requireAdmin();
  const { id } = await params;
  const idPlantilla = Number(id);

  const supabase = createAdminClient();
  const { data: plantilla } = await supabase
    .from("plantillas_diploma")
    .select("*")
    .eq("id_plantilla", idPlantilla)
    .single();

  if (!plantilla) notFound();

  // Cursos que ya usan esta plantilla — de ahí sale la lista de
  // participantes reales para previsualizar sin salir del picker.
  const { data: cursos } = await supabase
    .from("cursos")
    .select("id_curso, titulo")
    .eq("parent_plantilla", idPlantilla)
    .order("titulo", { ascending: true });

  return (
    <div>
      <Link
        href="/admin/cursos/plantillas"
        className="mb-4 inline-block text-xs font-medium text-slate-500 hover:text-slate-700"
      >
        ← Volver a plantillas
      </Link>

      <div className="mx-auto mb-6 max-w-5xl text-center">
        <h1 className="mb-1 text-xl font-semibold text-slate-900">
          Ubicar cajas — {plantilla.nombre}
        </h1>
        <p className="text-sm text-slate-500">
          Dibuja sobre el PDF dónde va cada dato. El nombre del participante
          es obligatorio; título, fecha y QR son opcionales — y puedes agregar
          cuantas cajas de texto fijo (literal) quieras, ej. una firma o un lema.
        </p>
      </div>

      <PlantillaPicker
        idPlantilla={plantilla.id_plantilla}
        pdfUrl={plantilla.pdf_url}
        anchoPt={plantilla.ancho_pt}
        altoPt={plantilla.alto_pt}
        cajasIniciales={{
          nombre: plantilla.caja_nombre as unknown as CajaPdf,
          titulo: plantilla.caja_titulo as unknown as CajaPdf | null,
          fecha: plantilla.caja_fecha as unknown as CajaPdf | null,
          qr: plantilla.caja_qr as unknown as CajaPdf | null,
        }}
        cajasTextoIniciales={(plantilla.cajas_texto as unknown as CajaTexto[] | null) ?? []}
        fuenteInicial={plantilla.fuente as FuenteId}
        fuenteCustomNombreInicial={plantilla.fuente_custom_nombre}
        cursosDisponibles={cursos ?? []}
      />
    </div>
  );
}
