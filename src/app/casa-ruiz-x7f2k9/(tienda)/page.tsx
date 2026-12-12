import { createAdminClient } from "@/lib/supabase/admin";
import { Catalogo } from "./catalogo";
import { estaVigente } from "@/lib/casaruiz/campanas";
import type { Producto } from "@/lib/casaruiz/productos";

export const dynamic = "force-dynamic";

export default async function CasaRuizPage() {
  const supabase = createAdminClient();

  const [{ data: productos }, { data: campanas }] = await Promise.all([
    supabase
      .from("casaruiz_productos")
      .select("*")
      .eq("activo", true)
      .order("categoria", { ascending: true })
      .order("nombre", { ascending: true }),
    supabase.from("casaruiz_campanas").select("*"),
  ]);

  const vigentes = (campanas ?? []).filter(estaVigente);

  let relaciones: { id_campana: number; producto: Producto | null }[] = [];
  if (vigentes.length > 0) {
    const { data } = await supabase
      .from("casaruiz_campana_productos")
      .select("id_campana, producto:casaruiz_productos(*)")
      .in(
        "id_campana",
        vigentes.map((c) => c.id_campana)
      );
    relaciones = data ?? [];
  }

  const campanasConProductos = vigentes
    .map((campana) => ({
      campana,
      productos: relaciones
        .filter((r) => r.id_campana === campana.id_campana && r.producto?.activo)
        .map((r) => r.producto as Producto),
    }))
    .filter((c) => c.productos.length > 0);

  return <Catalogo productos={productos ?? []} campanas={campanasConProductos} />;
}
