import { createAdminClient } from "@/lib/supabase/admin";
import { Catalogo } from "./catalogo";

export const dynamic = "force-dynamic";

export default async function CasaRuizPage() {
  const supabase = createAdminClient();
  const { data: productos } = await supabase
    .from("casaruiz_productos")
    .select("*")
    .eq("activo", true)
    .order("categoria", { ascending: true })
    .order("nombre", { ascending: true });

  return <Catalogo productos={productos ?? []} />;
}
