import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { RichTextContent } from "@/components/rich-text/rich-text-content";
import { getEncuestaSessionId } from "@/lib/encuestas/session-cookie";
import { comenzarEncuesta } from "./actions";

export default async function EncuestaLandingPage({
  params,
}: PageProps<"/encuesta/[slug]">) {
  const { slug } = await params;

  const supabase = createAdminClient();
  const { data: encuesta } = await supabase
    .from("encuestas")
    .select("*, encuesta_preguntas(count)")
    .eq("slug", slug)
    .single();

  if (!encuesta) notFound();

  // Si ya tiene una sesión de ESTA encuesta en curso o completada, no
  // arranca otra — la retoma o la manda a agradecimiento.
  const idSesionActual = await getEncuestaSessionId();
  if (idSesionActual) {
    const { data: sesion } = await supabase
      .from("encuesta_sesiones")
      .select("id_sesion, completado_en, encuestas(slug)")
      .eq("id_sesion", idSesionActual)
      .single();

    if (sesion?.encuestas?.slug === slug) {
      if (sesion.completado_en) redirect(`/encuesta/${slug}/gracias`);
      redirect(`/encuesta/${slug}/responder`);
    }
  }

  const numPreguntas = encuesta.encuesta_preguntas?.[0]?.count ?? 0;
  const ahora = new Date();
  const antesDeInicio =
    encuesta.fecha_inicio && ahora < new Date(encuesta.fecha_inicio);
  const despuesDeCierre =
    encuesta.fecha_fin && ahora > new Date(encuesta.fecha_fin);
  const disponible =
    encuesta.activa && numPreguntas > 0 && !antesDeInicio && !despuesDeCierre;

  const formatoFecha = (iso: string) =>
    new Date(iso).toLocaleString("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "America/Mexico_City",
    });

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Image src="/logo.png" alt="INACIEP" width={200} height={52} priority />
        </div>

        <h1 className="mb-1 text-center text-lg font-semibold text-slate-900">
          {encuesta.titulo}
        </h1>
        <RichTextContent
          html={encuesta.descripcion}
          className="mb-6 text-center text-sm text-slate-500"
        />

        {!disponible ? (
          <p className="text-center text-sm text-slate-500">
            {antesDeInicio && encuesta.fecha_inicio
              ? `Todavía no está disponible. Podrás responder desde el ${formatoFecha(encuesta.fecha_inicio)}.`
              : despuesDeCierre
                ? "La ventana para responder esta encuesta ya cerró."
                : "Esta encuesta no está disponible en este momento."}
          </p>
        ) : (
          <form action={comenzarEncuesta.bind(null, slug)} className="flex justify-center">
            <button
              type="submit"
              className="rounded-lg bg-[#0d1b42] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e]"
            >
              Comenzar
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-slate-400">
          Tus respuestas son anónimas.
        </p>
      </div>
    </div>
  );
}
