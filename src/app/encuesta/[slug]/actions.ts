"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { subirImagenEncuesta } from "@/lib/encuestas/imagenes";
import {
  setEncuestaSessionCookie,
  getEncuestaSessionId,
} from "@/lib/encuestas/session-cookie";

export type ResponderState = { error: string | null };

/** Crea la sesión anónima y redirige al formulario de preguntas. */
export async function comenzarEncuesta(slug: string) {
  const supabase = createAdminClient();
  const { data: encuesta } = await supabase
    .from("encuestas")
    .select("id_encuesta, activa, fecha_inicio, fecha_fin")
    .eq("slug", slug)
    .single();

  if (!encuesta || !encuesta.activa) redirect(`/encuesta/${slug}`);

  const ahora = new Date();
  if (encuesta.fecha_inicio && ahora < new Date(encuesta.fecha_inicio)) {
    redirect(`/encuesta/${slug}`);
  }
  if (encuesta.fecha_fin && ahora > new Date(encuesta.fecha_fin)) {
    redirect(`/encuesta/${slug}`);
  }

  const { data: sesion, error } = await supabase
    .from("encuesta_sesiones")
    .insert({ parent_encuesta: encuesta.id_encuesta })
    .select("id_sesion")
    .single();

  if (error || !sesion) {
    console.error("[comenzarEncuesta]", error);
    redirect(`/encuesta/${slug}`);
  }

  await setEncuestaSessionCookie(sesion.id_sesion);
  redirect(`/encuesta/${slug}/responder`);
}

/**
 * Guarda todas las respuestas de una sola vez (formulario de una sola
 * página, sin paginado por pregunta) y marca la sesión como completada.
 */
export async function enviarRespuestas(
  slug: string,
  _prevState: ResponderState,
  formData: FormData
): Promise<ResponderState> {
  const idSesion = await getEncuestaSessionId();
  if (!idSesion) redirect(`/encuesta/${slug}`);

  const supabase = createAdminClient();
  const { data: sesion } = await supabase
    .from("encuesta_sesiones")
    .select("*, encuestas(id_encuesta, slug, activa)")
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

  for (const p of preguntas ?? []) {
    const campo = `pregunta_${p.id_pregunta}`;

    if (p.tipo === "imagen") {
      const file = formData.get(campo);
      if (!(file instanceof File) || file.size === 0) {
        if (p.requerida) {
          return { error: `Falta responder: "${p.texto}"` };
        }
        continue;
      }
      const url = await subirImagenEncuesta(
        supabase,
        `respuesta-${idSesion}-${p.id_pregunta}`,
        file
      );
      if (url) {
        await supabase.from("encuesta_respuestas").upsert(
          {
            parent_sesion: idSesion,
            parent_pregunta: p.id_pregunta,
            respuesta_imagen_url: url,
          },
          { onConflict: "parent_sesion,parent_pregunta" }
        );
      }
      continue;
    }

    const valor = String(formData.get(campo) ?? "").trim();
    if (!valor) {
      if (p.requerida) return { error: `Falta responder: "${p.texto}"` };
      continue;
    }

    await supabase.from("encuesta_respuestas").upsert(
      {
        parent_sesion: idSesion,
        parent_pregunta: p.id_pregunta,
        respuesta_texto: p.tipo === "texto_libre" ? valor : null,
        respuesta_opcion:
          p.tipo === "opcion_multiple" || p.tipo === "si_no" ? valor : null,
        respuesta_escala: p.tipo === "escala" ? Number(valor) : null,
      },
      { onConflict: "parent_sesion,parent_pregunta" }
    );
  }

  await supabase
    .from("encuesta_sesiones")
    .update({ completado_en: new Date().toISOString() })
    .eq("id_sesion", idSesion);

  redirect(`/encuesta/${slug}/gracias`);
}
