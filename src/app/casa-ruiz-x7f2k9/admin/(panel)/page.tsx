import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { ProductosTabla } from "./productos-tabla";

export const dynamic = "force-dynamic";

export default async function AdminProductosPage() {
  const supabase = createAdminClient();
  const { data: productos } = await supabase
    .from("casaruiz_productos")
    .select("*")
    .order("activo", { ascending: false })
    .order("nombre", { ascending: true });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Productos</h1>
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {productos?.length ?? 0} producto(s) en total.
          </p>
        </div>
        <Link href="/casa-ruiz-x7f2k9/admin/productos/nuevo" className="btn btn-primary">
          + Nuevo producto
        </Link>
      </div>

      <ProductosTabla productos={productos ?? []} />
    </div>
  );
}
