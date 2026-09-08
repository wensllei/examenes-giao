import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { eliminarCurso } from "./actions";

export default async function CursosPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: cursos } = await supabase
    .from("cursos")
    .select(
      "*, plantillas_diploma(nombre), curso_participantes(id_participante), diplomas(id_diploma)"
    )
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Cursos</h1>
          <p className="text-sm text-slate-500">
            Cursos con diploma en PDF generado automáticamente — distinto
            de las certificaciones, que se siguen imprimiendo físicamente.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/cursos/plantillas"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Plantillas de diploma
          </Link>
          <Link
            href="/admin/cursos/nuevo"
            className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
          >
            Nuevo curso
          </Link>
        </div>
      </div>

      {!cursos || cursos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay cursos. Crea el primero — antes te conviene subir
            una plantilla de diploma en &quot;Plantillas de diploma&quot;.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Título</th>
                <th className="px-4 py-3 font-medium">Plantilla</th>
                <th className="px-4 py-3 font-medium">Participantes</th>
                <th className="px-4 py-3 font-medium">Diplomas</th>
                <th className="px-4 py-3 font-medium">Validado</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cursos.map((c) => (
                <tr key={c.id_curso}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/cursos/${c.id_curso}`}
                      className="font-medium text-[#0d1b42] hover:underline"
                    >
                      {c.titulo}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {c.plantillas_diploma?.nombre ?? (
                      <span className="text-xs italic text-slate-400">
                        Sin asignar
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {c.curso_participantes?.length ?? 0}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {c.diplomas?.length ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        c.validado_por_inaciep
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {c.validado_por_inaciep ? "Validado por INACIEP" : "Sin validar"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/admin/cursos/${c.id_curso}/editar`}
                        className="text-xs font-medium text-[#0d1b42] hover:underline"
                      >
                        Editar
                      </Link>
                      <AccionBoton
                        action={eliminarCurso.bind(null, c.id_curso)}
                        label="Eliminar"
                        pendingLabel="…"
                        className="text-xs font-medium text-red-600 hover:underline"
                        confirmMessage={`¿Eliminar el curso "${c.titulo}"? Se borran también sus participantes y diplomas emitidos.`}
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
