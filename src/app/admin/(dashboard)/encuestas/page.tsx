import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AccionBoton } from "@/components/accion-boton";
import { toggleActivaEncuesta, regenerarSlug, eliminarEncuesta } from "./actions";
import { LinkEncuestaRow } from "./link-encuesta-row";

function formatFecha(iso: string) {
  return new Date(iso).toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  });
}

export default async function EncuestasPage() {
  await requireAdmin();

  const appUrl =
    process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const supabase = createAdminClient();
  const { data: encuestas } = await supabase
    .from("encuestas")
    .select("*, encuesta_preguntas(count), encuesta_sesiones(count)")
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Encuestas</h1>
          <p className="text-sm text-slate-500">
            Encuestas de satisfacción/servicio — acceso público por link,
            respuestas anónimas.
          </p>
        </div>
        <Link
          href="/admin/encuestas/nueva"
          className="rounded-lg bg-[#0d1b42] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
        >
          Nueva encuesta
        </Link>
      </div>

      {!encuestas || encuestas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Todavía no hay encuestas creadas.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {encuestas.map((e) => {
            const numPreguntas = e.encuesta_preguntas?.[0]?.count ?? 0;
            const numRespuestas = e.encuesta_sesiones?.[0]?.count ?? 0;
            const url = `${appUrl}/encuesta/${e.slug}`;

            return (
              <div
                key={e.id_encuesta}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-slate-900">{e.titulo}</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Creada {formatFecha(e.created_at)}
                      {(e.fecha_inicio || e.fecha_fin) && (
                        <>
                          {" · "}
                          {e.fecha_inicio ? formatFecha(e.fecha_inicio) : "sin inicio"}
                          {" — "}
                          {e.fecha_fin ? formatFecha(e.fecha_fin) : "sin cierre"}
                        </>
                      )}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                        {numPreguntas} pregunta{numPreguntas === 1 ? "" : "s"}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                        {numRespuestas} respuesta{numRespuestas === 1 ? "" : "s"}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium ${
                          e.activa
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {e.activa ? "Activa" : "Desactivada"}
                      </span>
                    </div>

                    <LinkEncuestaRow
                      url={url}
                      regenerarAction={regenerarSlug.bind(null, e.id_encuesta)}
                    />
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/encuestas/${e.id_encuesta}/preguntas`}
                        className="font-medium text-[#0d1b42] hover:underline"
                      >
                        Preguntas
                      </Link>
                      <Link
                        href={`/admin/encuestas/${e.id_encuesta}/resultados`}
                        className="font-medium text-[#0d1b42] hover:underline"
                      >
                        Resultados
                      </Link>
                      <Link
                        href={`/admin/encuestas/${e.id_encuesta}/editar`}
                        className="font-medium text-[#0d1b42] hover:underline"
                      >
                        Editar
                      </Link>
                    </div>
                    <div className="flex items-center gap-3">
                      <AccionBoton
                        action={toggleActivaEncuesta.bind(null, e.id_encuesta, !e.activa)}
                        label={e.activa ? "Desactivar" : "Activar"}
                        pendingLabel="Guardando…"
                        className="font-medium text-slate-500 hover:underline"
                      />
                      <AccionBoton
                        action={eliminarEncuesta.bind(null, e.id_encuesta)}
                        label="Eliminar"
                        pendingLabel="Eliminando…"
                        className="font-medium text-red-600 hover:underline"
                        confirmMessage={`¿Eliminar "${e.titulo}"? Solo se puede si todavía no tiene respuestas.`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
