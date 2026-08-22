import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import {
  agregarInstitucion,
  eliminarInstitucion,
  moverInstitucion,
} from "./actions";
import { AgregarInstitucionForm } from "./agregar-institucion-form";

export default async function InstitucionesCertificacionPage({
  params,
}: PageProps<"/admin/certificaciones/[id]/instituciones">) {
  await requireAdmin();
  const { id } = await params;
  const idCert = Number(id);

  const supabase = createAdminClient();
  const [{ data: certificacion }, { data: instituciones }] = await Promise.all([
    supabase.from("certificaciones").select("id_cert, nombre").eq("id_cert", idCert).single(),
    supabase
      .from("certificacion_instituciones")
      .select("*")
      .eq("parent_cert", idCert)
      .order("orden", { ascending: true }),
  ]);

  if (!certificacion) notFound();

  const filas = instituciones ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/admin/certificaciones"
          className="mb-2 inline-block text-xs font-medium text-slate-500 hover:text-slate-700"
        >
          ← Volver a certificaciones
        </Link>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {certificacion.nombre}
        </p>
        <h1 className="text-xl font-semibold text-slate-900">
          Instituciones que avalan esta certificación
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Sus logos se muestran en fila horizontal en el validador público de
          certificados, y el texto "Validación emitida conjuntamente por…" se
          arma automáticamente con esta lista. Sube el logo con buen tamaño
          (recomendado: fondo transparente, altura mínima 200px).
        </p>
      </div>

      {filas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay instituciones agregadas para esta certificación —
            el validador no mostrará ningún logo ni el párrafo de "emitida
            por" hasta que agregues al menos una.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filas.map((inst, i) => (
            <div
              key={inst.id_institucion}
              className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={inst.logo_url}
                alt={inst.nombre}
                className="h-12 w-32 shrink-0 rounded border border-slate-100 object-contain"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-slate-900">{inst.nombre}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-xs">
                <AccionBoton
                  action={moverInstitucion.bind(null, idCert, inst.id_institucion, "arriba")}
                  label="↑"
                  pendingLabel="…"
                  className="rounded border border-slate-300 px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  silencioso
                />
                <AccionBoton
                  action={moverInstitucion.bind(null, idCert, inst.id_institucion, "abajo")}
                  label="↓"
                  pendingLabel="…"
                  className="rounded border border-slate-300 px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  silencioso
                />
                <AccionBoton
                  action={eliminarInstitucion.bind(null, idCert, inst.id_institucion)}
                  label="Eliminar"
                  pendingLabel="…"
                  className="font-medium text-red-600 hover:underline"
                  confirmMessage={`¿Quitar a "${inst.nombre}" de esta certificación?`}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <p className="mb-3 text-sm font-medium text-slate-700">
          Agregar institución
        </p>
        <AgregarInstitucionForm action={agregarInstitucion.bind(null, idCert)} />
      </div>
    </div>
  );
}
