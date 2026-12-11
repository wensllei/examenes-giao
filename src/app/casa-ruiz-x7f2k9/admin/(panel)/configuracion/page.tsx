import { createAdminClient } from "@/lib/supabase/admin";
import { obtenerConfiguracion } from "@/lib/casaruiz/config";
import { ConfiguracionForm } from "./configuracion-form";
import { actualizarConfiguracion } from "../../actions";

export const dynamic = "force-dynamic";

export default async function ConfiguracionPage() {
  const supabase = createAdminClient();
  const config = await obtenerConfiguracion(supabase);

  return (
    <div>
      <h1 className="font-display mb-6 text-2xl font-bold">Configuración</h1>
      <ConfiguracionForm config={config} action={actualizarConfiguracion} />
    </div>
  );
}
