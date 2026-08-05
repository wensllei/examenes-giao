import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getExamSessionId } from "./session-cookie";
import { finalizarSesion, segundosRestantes } from "./finalizar";

/**
 * Carga la sesión de examen activa del participante (vía cookie), aplicando
 * las mismas reglas de redirección en todos lados: sin cookie -> login, sin
 * iniciar -> instrucciones, completada -> fin, tiempo agotado -> finaliza y
 * manda a fin. Se usa tanto en /examen/pregunta (page) como en sus Server
 * Actions (guardar respuesta, etc.) para no duplicar la lógica.
 */
export async function cargarSesionActiva() {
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
  if (!sesion.iniciado_en) redirect("/examen/instrucciones");

  const { data: examen } = await supabase
    .from("examenes")
    .select("*")
    .eq("id_exam", sesion.parent_exam)
    .single();

  if (!examen) redirect("/examen/login");

  const restante = segundosRestantes(sesion.iniciado_en, examen.tiempo_total_min);

  if (restante <= 0) {
    await finalizarSesion(supabase, idSesion);
    redirect("/examen/fin");
  }

  return { supabase, sesion, examen, restante };
}
