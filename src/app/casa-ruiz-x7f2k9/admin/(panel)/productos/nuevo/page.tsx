import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { obtenerConfiguracion } from "@/lib/casaruiz/config";
import { ProductoForm } from "../../producto-form";
import { crearProducto } from "../../../actions";

export default async function NuevoProductoPage() {
  const config = await obtenerConfiguracion(createAdminClient());

  return (
    <div>
      <Link
        href="/casa-ruiz-x7f2k9/admin"
        className="mb-2 inline-block text-sm font-medium hover:underline"
        style={{ color: "hsl(var(--muted-foreground))" }}
      >
        ← Volver a productos
      </Link>
      <h1 className="font-display mb-6 text-2xl font-bold">Nuevo producto</h1>
      <ProductoForm unidadesActivas={config.unidades_activas} action={crearProducto} />
    </div>
  );
}
