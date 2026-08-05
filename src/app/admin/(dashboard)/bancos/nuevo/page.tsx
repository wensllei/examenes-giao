import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { BancoForm } from "../banco-form";
import { createBanco } from "../actions";

export default async function NuevoBancoPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: certificaciones } = await supabase
    .from("certificaciones")
    .select("id_cert, nombre")
    .order("nombre", { ascending: true });

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Nuevo banco de preguntas
      </h1>
      {!certificaciones || certificaciones.length === 0 ? (
        <p className="text-sm text-slate-500">
          Primero crea una certificación en{" "}
          <a href="/admin/certificaciones" className="text-[#0d1b42] underline">
            Certificaciones
          </a>
          .
        </p>
      ) : (
        <BancoForm certificaciones={certificaciones} action={createBanco} />
      )}
    </div>
  );
}
