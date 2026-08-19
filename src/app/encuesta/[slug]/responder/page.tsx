import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEncuestaSessionId } from "@/lib/encuestas/session-cookie";
import { enviarRespuestas } from "../actions";
import { ResponderForm } from "./responder-form";

export default async function ResponderEncuestaPage({
  params,
}: PageProps<"/encuesta/[slug]/responder">) {
  const { slug } = await params;

  const idSesion = await getEncuestaSessionId();
  if (!idSesion) redirect(`/encuesta/${slug}`);

  const supabase = createAdminClient();
  const { data: sesion } = await supabase
    .from("encuesta_sesiones")
    .select("*, encuestas(*)")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion || sesion.encuestas?.slug !== slug) redirect(`/encuesta/${slug}`);
  if (sesion.completado_en) redirect(`/encuesta/${slug}/gracias`);

  const { data: preguntas } = await supabase
    .from("encuesta_preguntas")
    .select("*")
    .eq("parent_encuesta", sesion.parent_encuesta)
    .eq("activa", true)
    .order("orden", { ascending: true });

  if (!preguntas || preguntas.length === 0) notFound();

  return (
    <div className="flex min-h-screen justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Image src="/logo.png" alt="INACIEP" width={200} height={52} priority />
        </div>
        <h1 className="mb-6 text-center text-lg font-semibold text-slate-900">
          {sesion.encuestas?.titulo}
        </h1>

        <ResponderForm preguntas={preguntas} action={enviarRespuestas.bind(null, slug)} />
      </div>
    </div>
  );
}
