import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { ScrollReveal } from "@/components/scroll-reveal";
import { toggleActivoBanco, eliminarBanco } from "./actions";

export default async function BancosPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: bancos } = await supabase
    .from("bancos_preguntas")
    .select("*, banco_items(count)")
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Bancos de preguntas
          </h1>
          <p className="text-sm text-slate-500">
            Nombra el banco y carga sus preguntas — luego elige qué banco usa
            cada examen al crearlo.
          </p>
        </div>
        <Link
          href="/admin/bancos/nuevo"
          className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
        >
          Nuevo banco
        </Link>
      </div>

      {!bancos || bancos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay bancos de preguntas.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Preguntas</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <ScrollReveal variant="tr" colSpan={4}>
              {bancos.map((banco) => (
                <tr key={banco.id_banco}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/bancos/${banco.id_banco}`}
                      className="font-medium text-slate-900 hover:underline"
                    >
                      {banco.nombre}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {banco.banco_items?.[0]?.count ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        banco.activo
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {banco.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <AccionBoton
                        action={toggleActivoBanco.bind(
                          null,
                          banco.id_banco,
                          !banco.activo
                        )}
                        label={banco.activo ? "Desactivar" : "Activar"}
                        pendingLabel="…"
                        className="text-xs font-medium text-slate-500 hover:text-slate-700"
                        silencioso
                      />
                      <Link
                        href={`/admin/bancos/${banco.id_banco}/editar`}
                        className="text-xs font-medium text-[#0d1b42] hover:underline"
                      >
                        Editar
                      </Link>
                      <AccionBoton
                        action={eliminarBanco.bind(null, banco.id_banco)}
                        label="Eliminar"
                        pendingLabel="…"
                        className="text-xs font-medium text-red-600 hover:underline"
                        confirmMessage={`¿Eliminar el banco "${banco.nombre}" y sus preguntas? Solo se puede si ningún examen lo usa.`}
                        silencioso
                      />
                    </div>
                  </td>
                </tr>
              ))}
              </ScrollReveal>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
