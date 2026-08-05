import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { ParticipanteForm } from "../participante-form";
import { createParticipante } from "../actions";

export default async function NuevoParticipantePage() {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: examenes } = await supabase
    .from("examenes")
    .select("id_exam, titulo, certificaciones(nombre)")
    .order("titulo", { ascending: true });

  const opciones = (examenes ?? []).map((e) => ({
    id_exam: e.id_exam,
    titulo: e.titulo,
    certNombre: e.certificaciones?.nombre ?? null,
  }));

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Nuevo participante
      </h1>
      {opciones.length === 0 ? (
        <p className="text-sm text-slate-500">
          Primero crea un examen en{" "}
          <a href="/admin/examenes" className="text-[#0d1b42] underline">
            Exámenes
          </a>
          .
        </p>
      ) : (
        <ParticipanteForm examenes={opciones} action={createParticipante} />
      )}
    </div>
  );
}
