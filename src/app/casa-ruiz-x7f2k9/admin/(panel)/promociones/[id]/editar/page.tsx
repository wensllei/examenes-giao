import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { CampanaForm } from "../../campana-form";
import { ProductosCampana } from "../../productos-campana";
import { actualizarCampana } from "../../actions";

export default async function EditarCampanaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idCampana = Number(id);
  if (!Number.isInteger(idCampana)) notFound();

  const supabase = createAdminClient();
  const [{ data: campana }, { data: relaciones }] = await Promise.all([
    supabase.from("casaruiz_campanas").select("*").eq("id_campana", idCampana).maybeSingle(),
    supabase
      .from("casaruiz_campana_productos")
      .select("producto:casaruiz_productos(id_producto, nombre, sku, imagenes)")
      .eq("id_campana", idCampana),
  ]);

  if (!campana) notFound();

  const productosIniciales = (relaciones ?? [])
    .map((r) => r.producto)
    .filter((p): p is NonNullable<typeof p> => p !== null);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/casa-ruiz-x7f2k9/admin/promociones"
          className="mb-2 inline-block text-sm font-medium hover:underline"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          ← Volver a promociones
        </Link>
        <h1 className="font-display text-2xl font-bold">Editar campaña</h1>
      </div>

      <CampanaForm campana={campana} action={actualizarCampana.bind(null, idCampana)} />
      <ProductosCampana idCampana={idCampana} productosIniciales={productosIniciales} />
    </div>
  );
}
