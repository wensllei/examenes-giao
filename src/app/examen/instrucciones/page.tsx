import Image from "next/image";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getExamSessionId } from "@/lib/exam/session-cookie";
import { RichTextContent } from "@/components/rich-text/rich-text-content";
import { ComenzarButton } from "./comenzar-button";

export default async function InstruccionesPage() {
  const idSesion = await getExamSessionId();
  if (!idSesion) redirect("/examen/login");

  const supabase = createAdminClient();
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("*")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion) redirect("/examen/login");
  if (sesion.completado) redirect("/examen/fin");
  if (sesion.iniciado_en) redirect("/examen/pregunta");

  const { data: examen } = await supabase
    .from("examenes")
    .select("*, certificaciones(nombre)")
    .eq("id_exam", sesion.parent_exam)
    .single();

  if (!examen) redirect("/examen/login");

  // Formato explícito pedido: "DD/MM/AAAA hora: HH:MM:SS" (24h, hora de
  // México) — no el "medium"/"short" de Intl que ya se usa en otras vistas.
  function formatFechaHoraMX(iso: string): string {
    const partes = new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(new Date(iso));
    const get = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
    return `${get("day")}/${get("month")}/${get("year")} hora: ${get("hour")}:${get("minute")}:${get("second")}`;
  }

  const ahora = new Date();
  const estado =
    ahora < new Date(examen.fecha_inicio)
      ? "antes"
      : ahora > new Date(examen.fecha_fin)
        ? "despues"
        : "activo";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Image src="/logo.png" alt="INACIEP" width={200} height={52} priority />
        </div>

        <p className="text-center text-xs font-medium uppercase tracking-wide text-slate-400">
          {examen.certificaciones?.nombre}
        </p>
        <h1 className="mb-1 text-center text-lg font-semibold text-slate-900">
          {examen.titulo}
        </h1>
        <div className="mb-4">
          <RichTextContent
            html={examen.cert_descripcion}
            className="text-center text-sm text-slate-500"
          />
        </div>

        {examen.imagen_url && (
          <div className="mb-6 flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={examen.imagen_url}
              alt={`Curso: ${examen.titulo}`}
              className="max-h-56 w-full rounded-lg border border-slate-200 object-contain"
            />
            <p className="text-xs text-slate-400">
              Confirma que este examen corresponde al curso que tomaste.
            </p>
          </div>
        )}

        <div className="mb-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xl font-bold text-[#0d1b42]">
              {examen.num_preguntas}
            </div>
            <div className="text-xs text-slate-500">preguntas</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xl font-bold text-[#0d1b42]">
              {examen.tiempo_total_min}
            </div>
            <div className="text-xs text-slate-500">minutos</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xl font-bold text-[#0d1b42]">
              {examen.puntaje_min}%
            </div>
            <div className="text-xs text-slate-500">para aprobar</div>
          </div>
        </div>

        <RichTextContent html={examen.msg_inicio} className="mb-6 text-sm text-slate-600" />

        <p className="mb-6 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          No cierres ni recargues el navegador una vez que inicies — el examen
          no se puede pausar y el cronómetro no se detiene.
        </p>

        {estado === "despues" && (
          <p className="text-center text-sm text-slate-500">
            La ventana para presentar este examen ya cerró.
          </p>
        )}
        {estado !== "despues" && (
          <div className="flex justify-center">
            <ComenzarButton
              disponible={estado === "activo"}
              fechaTexto={formatFechaHoraMX(examen.fecha_inicio)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
