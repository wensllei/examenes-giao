import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { FilaProducto } from "./fila-producto";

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

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: "hsl(var(--border))" }}>
              <th className="px-4 py-3 font-semibold">Producto</th>
              <th className="px-4 py-3 font-semibold">SKU</th>
              <th className="px-4 py-3 font-semibold">Categoría</th>
              <th className="px-4 py-3 font-semibold">Precio</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {(productos ?? []).map((p) => (
              <FilaProducto key={p.id_producto} producto={p} />
            ))}
            {(productos ?? []).length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center" style={{ color: "hsl(var(--muted-foreground))" }}>
                  Aún no hay productos.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
