import Image from "next/image";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getExamSessionId } from "@/lib/exam/session-cookie";
import { finalizarSesion } from "@/lib/exam/finalizar";
import { RichTextContent } from "@/components/rich-text/rich-text-content";
import { salir } from "./actions";

export default async function FinPage() {
  const idSesion = await getExamSessionId();
  if (!idSesion) redirect("/examen/login");

  const supabase = createAdminClient();

  let { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("*")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion) redirect("/examen/login");

  // Si por alguna razón llegó aquí sin estar finalizada (ej. navegación
  // directa), se cierra ahora con lo que haya alcanzado a responder.
  if (!sesion.completado) {
    const actualizada = await finalizarSesion(supabase, idSesion);
    if (actualizada) sesion = actualizada;
  }

  const { data: examen } = await supabase
    .from("examenes")
    .select("titulo, msg_fin")
    .eq("id_exam", sesion.parent_exam)
    .single();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mb-6 flex justify-center">
          <Image src="/logo.png" alt="INACIEP" width={200} height={52} priority />
        </div>

        <div className="mb-4 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl text-emerald-600">
            ✓
          </div>
        </div>

        <h1 className="mb-2 text-lg font-semibold text-slate-900">
          {examen?.titulo}
        </h1>
        <p className="mb-4 text-sm text-slate-600">
          Tus respuestas han sido registradas. El equipo de INACIEP revisará
          tu evaluación y los resultados se comunicarán por correo
          electrónico.
        </p>

        <RichTextContent html={examen?.msg_fin} className="mb-4 text-sm text-slate-500" />

        <form action={salir}>
          <button
            type="submit"
            className="mt-2 text-sm font-medium text-slate-400 hover:text-slate-600"
          >
            Salir
          </button>
        </form>
      </div>
    </div>
  );
}
