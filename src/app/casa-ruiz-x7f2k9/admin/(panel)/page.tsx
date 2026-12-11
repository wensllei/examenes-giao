import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { ProductosTabla } from "./productos-tabla";

export const dynamic = "force-dynamic";

const POR_PAGINA = 24;

type SearchParams = Promise<{ [clave: string]: string | string[] | undefined }>;

export default async function AdminProductosPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  const busqueda = typeof sp.q === "string" ? sp.q : "";
  const categoria = typeof sp.categoria === "string" ? sp.categoria : "todas";
  const clasificacion = typeof sp.clasificacion === "string" ? sp.clasificacion : "todas";

  const supabase = createAdminClient();

  let query = supabase.from("casaruiz_productos").select("*", { count: "exact" });
  if (busqueda.trim()) {
    const q = busqueda.trim().replace(/[%,]/g, "");
    query = query.or(`nombre.ilike.%${q}%,sku.ilike.%${q}%`);
  }
  if (categoria !== "todas") query = query.eq("categoria", categoria);
  if (clasificacion !== "todas") query = query.eq("clasificacion", clasificacion);

  const desde = (pagina - 1) * POR_PAGINA;
  const [{ data: productos, count }, { data: todas }] = await Promise.all([
    query
      .order("activo", { ascending: false })
      .order("nombre", { ascending: true })
      .range(desde, desde + POR_PAGINA - 1),
    // Solo 2 columnas de TODO el catálogo, para armar los <select> de
    // categoría/clasificación sin cargar cada producto completo (fotos,
    // precio, etc.) — liviano incluso con miles de filas.
    supabase.from("casaruiz_productos").select("categoria, clasificacion"),
  ]);

  const categorias = Array.from(new Set((todas ?? []).map((p) => p.categoria))).sort();
  const clasificaciones = Array.from(
    new Set(
      (todas ?? [])
        .filter((p) => categoria === "todas" || p.categoria === categoria)
        .map((p) => p.clasificacion)
    )
  ).sort();

  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Productos</h1>
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {count ?? 0} producto(s) en total.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/casa-ruiz-x7f2k9/admin/productos/importar" className="btn btn-outline">
            Importar Excel
          </Link>
          <Link href="/casa-ruiz-x7f2k9/admin/productos/nuevo" className="btn btn-primary">
            + Nuevo producto
          </Link>
        </div>
      </div>

      <ProductosTabla
        productos={productos ?? []}
        categorias={categorias}
        clasificaciones={clasificaciones}
        pagina={pagina}
        totalPaginas={totalPaginas}
        busqueda={busqueda}
        categoriaActual={categoria}
        clasificacionActual={clasificacion}
      />
    </div>
  );
}
