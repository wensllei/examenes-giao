import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { FilaCampana } from "./fila-campana";

export const dynamic = "force-dynamic";

export default async function AdminPromocionesPage() {
  const supabase = createAdminClient();
  const [{ data: campanas }, { data: relaciones }] = await Promise.all([
    supabase.from("casaruiz_campanas").select("*").order("fecha_inicio", { ascending: false }),
    supabase.from("casaruiz_campana_productos").select("id_campana"),
  ]);

  const conteos = new Map<number, number>();
  for (const r of relaciones ?? []) {
    conteos.set(r.id_campana, (conteos.get(r.id_campana) ?? 0) + 1);
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Promociones</h1>
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {campanas?.length ?? 0} campaña(s) en total.
          </p>
        </div>
        <Link href="/casa-ruiz-x7f2k9/admin/promociones/nueva" className="btn btn-primary">
          + Nueva campaña
        </Link>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: "hsl(var(--border))" }}>
              <th className="px-4 py-3 font-semibold">Campaña</th>
              <th className="px-4 py-3 font-semibold">Fechas</th>
              <th className="px-4 py-3 font-semibold">Productos</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {(campanas ?? []).map((c) => (
              <FilaCampana key={c.id_campana} campana={c} totalProductos={conteos.get(c.id_campana) ?? 0} />
            ))}
            {(campanas?.length ?? 0) === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center" style={{ color: "hsl(var(--muted-foreground))" }}>
                  Aún no hay campañas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
