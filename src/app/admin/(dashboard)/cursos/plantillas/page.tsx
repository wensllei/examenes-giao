import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { eliminarPlantilla } from "./actions";
import { SubirPlantillaForm } from "./subir-plantilla-form";

export default async function PlantillasDiplomaPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: plantillas } = await supabase
    .from("plantillas_diploma")
    .select("id_plantilla, nombre, pdf_url, caja_titulo, caja_fecha, caja_qr, created_at")
    .order("created_at", { ascending: false });

  return (
    <div>
      <Link
        href="/admin/cursos"
        className="mb-4 inline-block text-xs font-medium text-slate-500 hover:text-slate-700"
      >
        ← Volver a cursos
      </Link>

      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Plantillas de diploma
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Sube un PDF en blanco y ubica dónde va cada dato — se puede
        reutilizar en varios cursos, solo cambia el título del curso y el
        nombre del participante.
      </p>

      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
        <SubirPlantillaForm />
      </div>

      {!plantillas || plantillas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay plantillas subidas.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Cajas configuradas</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {plantillas.map((p) => (
                <tr key={p.id_plantilla}>
                  <td className="px-4 py-3 text-slate-900">
                    <a
                      href={p.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium hover:underline"
                    >
                      {p.nombre}
                    </a>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    Nombre
                    {p.caja_titulo && " · Título"}
                    {p.caja_fecha && " · Fecha"}
                    {p.caja_qr && " · QR"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3 text-xs">
                      <Link
                        href={`/admin/cursos/plantillas/${p.id_plantilla}/picker`}
                        className="font-medium text-[#0d1b42] hover:underline"
                      >
                        Editar cajas
                      </Link>
                      <AccionBoton
                        action={eliminarPlantilla.bind(null, p.id_plantilla)}
                        label="Eliminar"
                        pendingLabel="Eliminando…"
                        className="font-medium text-red-600 hover:underline"
                        confirmMessage={`¿Eliminar la plantilla "${p.nombre}"? Solo se puede si ningún curso la está usando.`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
