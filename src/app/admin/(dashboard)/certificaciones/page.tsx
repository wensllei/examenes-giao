import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { RichTextContent } from "@/components/rich-text/rich-text-content";
import { toggleActivoCertificacion, eliminarCertificacion } from "./actions";

export default async function CertificacionesPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: certificaciones } = await supabase
    .from("certificaciones")
    .select("*")
    .order("nombre", { ascending: true });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Certificaciones
          </h1>
          <p className="text-sm text-slate-500">
            Catálogo de certificaciones. Cada una tiene sus propios bancos de
            preguntas y numeración de folio.
          </p>
        </div>
        <Link
          href="/admin/certificaciones/nueva"
          className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
        >
          Nueva certificación
        </Link>
      </div>

      {!certificaciones || certificaciones.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay certificaciones. Crea la primera para poder armar
            bancos de preguntas y exámenes.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Prefijo</th>
                <th className="px-4 py-3 font-medium">Sede</th>
                <th className="px-4 py-3 font-medium">Serie inicial</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {certificaciones.map((cert) => (
                <tr key={cert.id_cert}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/certificaciones/${cert.id_cert}/certificados`}
                      className="font-medium text-[#0d1b42] hover:underline"
                      title="Ver participantes certificados de esta certificación"
                    >
                      {cert.nombre}
                    </Link>
                    <RichTextContent
                      html={cert.descripcion}
                      className="line-clamp-2 max-w-md text-xs text-slate-400"
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {cert.prefijo}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{cert.sede}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {cert.serie_inicial}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        cert.activo
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {cert.activo ? "Activa" : "Inactiva"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <AccionBoton
                        action={toggleActivoCertificacion.bind(
                          null,
                          cert.id_cert,
                          !cert.activo
                        )}
                        label={cert.activo ? "Desactivar" : "Activar"}
                        pendingLabel="…"
                        className="text-xs font-medium text-slate-500 hover:text-slate-700"
                        silencioso
                      />
                      <Link
                        href={`/admin/certificaciones/${cert.id_cert}/instituciones`}
                        className="text-xs font-medium text-[#0d1b42] hover:underline"
                      >
                        Logos
                      </Link>
                      <Link
                        href={`/admin/certificaciones/${cert.id_cert}/editar`}
                        className="text-xs font-medium text-[#0d1b42] hover:underline"
                      >
                        Editar
                      </Link>
                      <AccionBoton
                        action={eliminarCertificacion.bind(null, cert.id_cert)}
                        label="Eliminar"
                        pendingLabel="…"
                        className="text-xs font-medium text-red-600 hover:underline"
                        confirmMessage={`¿Eliminar la certificación "${cert.nombre}"? Solo se puede si no tiene exámenes ni certificados asociados.`}
                        silencioso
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
