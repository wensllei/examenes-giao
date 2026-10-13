import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { RichTextContent } from "@/components/rich-text/rich-text-content";
import { CursoParticipantesTable, type FilaParticipanteCurso } from "./curso-participantes-table";

export default async function CursoDetallePage({
  params,
}: PageProps<"/admin/cursos/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const idCurso = Number(id);

  const supabase = createAdminClient();
  const { data: curso } = await supabase
    .from("cursos")
    .select("*, plantillas_diploma(nombre)")
    .eq("id_curso", idCurso)
    .single();

  if (!curso) notFound();

  // Orden ascendente por id (= orden de inserción = orden de las filas del
  // Excel importado) — de ahí sale la numeración 1.pdf/2.pdf/... del ZIP.
  const { data: participantes } = await supabase
    .from("curso_participantes")
    .select("id_participante, nombre, email, diplomas(codigo_diploma, emitido_en, codigo_validacion)")
    .eq("parent_curso", idCurso)
    .order("id_participante", { ascending: true });

  const filas: FilaParticipanteCurso[] = (participantes ?? []).map((p) => ({
    id_participante: p.id_participante,
    nombre: p.nombre,
    email: p.email,
    diploma: p.diplomas
      ? {
          codigo_diploma: p.diplomas.codigo_diploma,
          emitido_en: p.diplomas.emitido_en,
          codigo_validacion: p.diplomas.codigo_validacion,
        }
      : null,
  }));

  return (
    <div>
      <Link
        href="/admin/cursos"
        className="mb-4 inline-block text-xs font-medium text-slate-500 hover:text-slate-700"
      >
        ← Volver a cursos
      </Link>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{curso.titulo}</h1>
          <RichTextContent
            html={curso.descripcion}
            className="mt-1 max-w-2xl text-sm text-slate-500"
          />
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
            <span>
              Plantilla:{" "}
              {curso.plantillas_diploma?.nombre ?? (
                <span className="italic text-slate-400">Sin asignar</span>
              )}
            </span>
            <span>·</span>
            <span
              className={
                curso.validado_por_inaciep ? "font-medium text-emerald-600" : "text-slate-400"
              }
            >
              {curso.validado_por_inaciep ? "Validado por INACIEP" : "Sin validar"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/cursos/${idCurso}/importar`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Importar desde Excel
          </Link>
          <Link
            href={`/admin/cursos/${idCurso}/nuevo-participante`}
            className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
          >
            Agregar participante
          </Link>
        </div>
      </div>

      {filas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay participantes en este curso.
          </p>
        </div>
      ) : (
        <CursoParticipantesTable
          idCurso={idCurso}
          participantes={filas}
          tienePlantilla={Boolean(curso.parent_plantilla)}
        />
      )}
    </div>
  );
}
