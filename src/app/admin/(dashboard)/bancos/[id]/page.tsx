import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { RichTextContent } from "@/components/rich-text/rich-text-content";
import { toggleActivoPregunta, eliminarPregunta } from "./preguntas/actions";

const TIPO_LABELS: Record<string, string> = {
  multiple: "Opción múltiple",
  verdadero_falso: "Verdadero / Falso",
  texto_libre: "Texto libre",
};

export default async function BancoDetallePage({
  params,
}: PageProps<"/admin/bancos/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const bancoId = Number(id);

  const supabase = createAdminClient();
  const [{ data: banco }, { data: preguntas }] = await Promise.all([
    supabase
      .from("bancos_preguntas")
      .select("*")
      .eq("id_banco", bancoId)
      .single(),
    supabase
      .from("banco_items")
      .select("*")
      .eq("parent_banco", bancoId)
      .order("created_at", { ascending: true }),
  ]);

  if (!banco) notFound();

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            {banco.nombre}
          </h1>
          <RichTextContent html={banco.descripcion} className="mt-1 text-sm text-slate-500" />
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/bancos/${bancoId}/editar`}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Editar banco
          </Link>
          <Link
            href={`/admin/bancos/${bancoId}/preguntas/importar`}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Importar desde Excel
          </Link>
          <Link
            href={`/admin/bancos/${bancoId}/preguntas/nueva`}
            className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
          >
            Agregar pregunta
          </Link>
        </div>
      </div>

      {!preguntas || preguntas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Este banco todavía no tiene preguntas.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {preguntas.map((p, i) => (
            <div
              key={p.id_item}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-400">
                      #{i + 1}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {TIPO_LABELS[p.tipo] ?? p.tipo}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        p.activo
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {p.activo ? "Activa" : "Inactiva"}
                    </span>
                  </div>
                  <p className="text-sm text-slate-900">{p.pregunta}</p>

                  {p.tipo === "multiple" && (
                    <ul className="mt-2 space-y-0.5 text-xs text-slate-500">
                      {(
                        [
                          ["A", p.opcion_a],
                          ["B", p.opcion_b],
                          ["C", p.opcion_c],
                          ["D", p.opcion_d],
                        ] as const
                      ).map(([letra, valor]) => {
                        if (!valor) return null;
                        const esCorrecta = p.respuesta_correcta === letra;
                        return (
                          <li
                            key={letra}
                            className={
                              esCorrecta
                                ? "font-semibold text-emerald-700"
                                : undefined
                            }
                          >
                            {letra}. {valor} {esCorrecta ? "✓" : ""}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {p.tipo === "verdadero_falso" && (
                    <p className="mt-2 text-xs font-medium text-emerald-700">
                      Correcta: {p.respuesta_correcta}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2 text-xs">
                  <Link
                    href={`/admin/bancos/${bancoId}/preguntas/${p.id_item}/editar`}
                    className="font-medium text-[#0d1b42] hover:underline"
                  >
                    Editar
                  </Link>
                  <AccionBoton
                    action={toggleActivoPregunta.bind(
                      null,
                      p.id_item,
                      bancoId,
                      !p.activo
                    )}
                    label={p.activo ? "Desactivar" : "Activar"}
                    pendingLabel="…"
                    className="font-medium text-slate-500 hover:text-slate-700"
                    silencioso
                  />
                  <AccionBoton
                    action={eliminarPregunta.bind(null, p.id_item, bancoId)}
                    label="Eliminar"
                    pendingLabel="…"
                    className="font-medium text-red-600 hover:underline"
                    confirmMessage="¿Eliminar esta pregunta? Solo se puede si nadie la ha respondido todavía."
                    silencioso
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
