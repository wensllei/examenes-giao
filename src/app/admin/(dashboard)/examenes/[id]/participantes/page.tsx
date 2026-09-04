import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { notificarTodosPendientes } from "./actions";
import { AccionBoton } from "@/components/accion-boton";
import { ParticipantesTable } from "./participantes-table";

export default async function ParticipantesPage({
  params,
}: PageProps<"/admin/examenes/[id]/participantes">) {
  await requireAdmin();
  const { id } = await params;
  const examId = Number(id);

  const supabase = createAdminClient();
  const { data: examen } = await supabase
    .from("examenes")
    .select("id_exam, titulo, certificaciones(nombre)")
    .eq("id_exam", examId)
    .single();

  if (!examen) notFound();

  const { data: participantes } = await supabase
    .from("participantes")
    .select(
      "*, exam_sesiones(id_sesion, password_exam, completado, puntaje, aprobado, iniciado_en, email_enviado, email_enviado_en, email_visto_en, created_at)"
    )
    .eq("parent_exam", examId)
    .order("created_at", { ascending: false })
    .order("created_at", { ascending: false, foreignTable: "exam_sesiones" });

  const pendientesDeNotificar = (participantes ?? []).filter((p) => {
    const ultima = p.exam_sesiones?.[0];
    return ultima && !ultima.email_enviado;
  }).length;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {examen.certificaciones?.nombre}
      </p>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Participantes — {examen.titulo}
          </h1>
          <p className="text-sm text-slate-500">
            Alta manual, credenciales de acceso y estado de cada intento.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {pendientesDeNotificar > 0 && (
            <AccionBoton
              action={notificarTodosPendientes.bind(null, examId)}
              label={`Notificar a todos (${pendientesDeNotificar})`}
              pendingLabel="Notificando…"
              className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 transition hover:bg-amber-100"
            />
          )}
          <Link
            href={`/admin/examenes/${examId}/participantes/importar`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Importar desde Excel
          </Link>
          <Link
            href={`/admin/examenes/${examId}/participantes/nuevo`}
            className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
          >
            Nuevo participante
          </Link>
        </div>
      </div>

      {!participantes || participantes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay participantes registrados en este examen.
          </p>
        </div>
      ) : (
        <ParticipantesTable
          participantes={participantes}
          examId={examId}
          exportarHref={`/admin/examenes/${examId}/participantes/exportar`}
        />
      )}
    </div>
  );
}
