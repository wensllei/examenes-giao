import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { obtenerConfiguracion } from "@/lib/casaruiz/config";
import { ProductoForm } from "../../../producto-form";
import { actualizarProducto } from "../../../../actions";

export default async function EditarProductoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idProducto = Number(id);
  if (!Number.isInteger(idProducto)) notFound();

  const supabase = createAdminClient();
  const [{ data: producto }, config] = await Promise.all([
    supabase.from("casaruiz_productos").select("*").eq("id_producto", idProducto).maybeSingle(),
    obtenerConfiguracion(supabase),
  ]);

  if (!producto) notFound();

  return (
    <div>
      <Link
        href="/casa-ruiz-x7f2k9/admin"
        className="mb-2 inline-block text-sm font-medium hover:underline"
        style={{ color: "hsl(var(--muted-foreground))" }}
      >
        ← Volver a productos
      </Link>
      <h1 className="font-display mb-6 text-2xl font-bold">Editar producto</h1>
      <ProductoForm
        producto={producto}
        unidadesActivas={config.unidades_activas}
        action={actualizarProducto.bind(null, idProducto)}
      />
    </div>
  );
}
