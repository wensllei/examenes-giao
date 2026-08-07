import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { ExamenForm } from "../examen-form";
import { createExamen } from "../actions";

export default async function NuevoExamenPage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const [{ data: certificaciones }, { data: bancosData }] = await Promise.all([
    supabase
      .from("certificaciones")
      .select("id_cert, nombre")
      .order("nombre", { ascending: true }),
    supabase
      .from("bancos_preguntas")
      .select("id_banco, nombre, banco_items(id_item, activo)")
      .eq("activo", true)
      .order("nombre", { ascending: true }),
  ]);

  const bancos = (bancosData ?? []).map((b) => ({
    id_banco: b.id_banco,
    nombre: b.nombre,
    preguntasActivas: (b.banco_items ?? []).filter((it) => it.activo).length,
  }));

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Nuevo examen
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
        <ExamenForm
          certificaciones={certificaciones}
          bancos={bancos}
          action={createExamen}
        />
      )}
    </div>
  );
}
