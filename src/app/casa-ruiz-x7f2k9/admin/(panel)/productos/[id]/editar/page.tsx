import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { ProductoForm } from "../../../producto-form";
import { actualizarProducto } from "../../../../actions";

export default async function EditarProductoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idProducto = Number(id);
  if (!Number.isInteger(idProducto)) notFound();

  const supabase = createAdminClient();
  const { data: producto } = await supabase
    .from("casaruiz_productos")
    .select("*")
    .eq("id_producto", idProducto)
    .maybeSingle();

  if (!producto) notFound();

  return (
    <div>
      <h1 className="font-display mb-6 text-2xl font-bold">Editar producto</h1>
      <ProductoForm producto={producto} action={actualizarProducto.bind(null, idProducto)} />
    </div>
  );
}
