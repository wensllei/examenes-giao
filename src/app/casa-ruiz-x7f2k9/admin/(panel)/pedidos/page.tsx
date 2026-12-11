import { createAdminClient } from "@/lib/supabase/admin";
import { obtenerConfiguracion } from "@/lib/casaruiz/config";
import { PedidosTabla } from "./pedidos-tabla";

export const dynamic = "force-dynamic";

export default async function AdminPedidosPage() {
  const supabase = createAdminClient();
  const [{ data: pedidos }, config] = await Promise.all([
    supabase.from("casaruiz_pedidos").select("*").order("created_at", { ascending: false }),
    obtenerConfiguracion(supabase),
  ]);

  const pendientes = pedidos?.filter((p) => p.estado === "pendiente").length ?? 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Pedidos</h1>
        <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
          {pedidos?.length ?? 0} pedido(s) en total · {pendientes} pendiente(s).
        </p>
      </div>

      <PedidosTabla
        pedidos={pedidos ?? []}
        requierePassword={config.completar_requiere_password}
        requiereGuia={config.completar_requiere_guia}
      />
    </div>
  );
}
