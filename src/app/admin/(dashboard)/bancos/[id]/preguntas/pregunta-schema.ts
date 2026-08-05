// Validación/normalización de preguntas, compartida entre el formulario
// individual (actions.ts) y la importación masiva desde Excel
// (importar/actions.ts). Una sola fuente de verdad para las reglas por tipo.

export const TIPOS = ["multiple", "verdadero_falso", "texto_libre"] as const;
export type Tipo = (typeof TIPOS)[number];

export type PreguntaInput = {
  tipo: Tipo;
  pregunta: string;
  opcion_a: string | null;
  opcion_b: string | null;
  opcion_c: string | null;
  opcion_d: string | null;
  respuesta_correcta: string | null;
};

export type PreguntaFieldsRaw = {
  tipo: string;
  pregunta: string;
  opcion_a: string;
  opcion_b: string;
  opcion_c: string;
  opcion_d: string;
  respuesta_correcta: string;
};

/** Acepta variantes razonables de cómo alguien podría escribir el tipo en Excel. */
export function normalizeTipo(raw: string): Tipo | null {
  const t = raw.trim().toLowerCase();
  if (["multiple", "opcion multiple", "opción multiple", "multiple choice", "abc"].includes(t)) {
    return "multiple";
  }
  if (
    ["verdadero_falso", "verdadero/falso", "verdadero-falso", "v/f", "vf"].includes(t)
  ) {
    return "verdadero_falso";
  }
  if (["texto_libre", "texto libre", "abierta", "libre"].includes(t)) {
    return "texto_libre";
  }
  return null;
}

function normalizeVF(raw: string): "Verdadero" | "Falso" | null {
  const t = raw.trim().toLowerCase();
  if (["verdadero", "v", "true", "1"].includes(t)) return "Verdadero";
  if (["falso", "f", "false", "0"].includes(t)) return "Falso";
  return null;
}

function normalizeLetra(raw: string): "A" | "B" | "C" | "D" | null {
  const t = raw.trim().toUpperCase();
  if (t === "A" || t === "B" || t === "C" || t === "D") return t;
  return null;
}

/**
 * Valida y normaliza los campos crudos de una pregunta (vengan de un
 * <form> o de una fila de Excel). Devuelve el objeto listo para insertar
 * en `banco_items`, o un mensaje de error legible.
 */
export function parsePreguntaFields(
  fields: PreguntaFieldsRaw
): PreguntaInput | { error: string } {
  const pregunta = fields.pregunta.trim();
  if (!pregunta) return { error: "El enunciado es obligatorio." };

  const tipo = normalizeTipo(fields.tipo);
  if (!tipo) {
    return {
      error: `Tipo de pregunta inválido: "${fields.tipo}". Usa multiple, verdadero_falso o texto_libre.`,
    };
  }

  if (tipo === "texto_libre") {
    return {
      tipo,
      pregunta,
      opcion_a: null,
      opcion_b: null,
      opcion_c: null,
      opcion_d: null,
      respuesta_correcta: null,
    };
  }

  if (tipo === "verdadero_falso") {
    const respuesta_correcta = normalizeVF(fields.respuesta_correcta);
    if (!respuesta_correcta) {
      return {
        error: `Respuesta correcta inválida para verdadero_falso: "${fields.respuesta_correcta}". Usa Verdadero o Falso.`,
      };
    }
    return {
      tipo,
      pregunta,
      opcion_a: null,
      opcion_b: null,
      opcion_c: null,
      opcion_d: null,
      respuesta_correcta,
    };
  }

  // multiple
  const opcion_a = fields.opcion_a.trim();
  const opcion_b = fields.opcion_b.trim();
  const opcion_c = fields.opcion_c.trim();
  const opcion_d = fields.opcion_d.trim();

  if (!opcion_a || !opcion_b) {
    return {
      error: "Las opciones A y B son obligatorias para preguntas de opción múltiple.",
    };
  }

  const opciones: Record<string, string> = { A: opcion_a, B: opcion_b };
  if (opcion_c) opciones.C = opcion_c;
  if (opcion_d) opciones.D = opcion_d;

  const respuesta_correcta = normalizeLetra(fields.respuesta_correcta);
  if (!respuesta_correcta || !opciones[respuesta_correcta]) {
    return {
      error: `Respuesta correcta inválida: "${fields.respuesta_correcta}". Debe ser A, B, C o D, y corresponder a una opción con texto.`,
    };
  }

  return {
    tipo,
    pregunta,
    opcion_a,
    opcion_b,
    opcion_c: opcion_c || null,
    opcion_d: opcion_d || null,
    respuesta_correcta,
  };
}

export function fieldsFromFormData(formData: FormData): PreguntaFieldsRaw {
  return {
    tipo: String(formData.get("tipo") ?? ""),
    pregunta: String(formData.get("pregunta") ?? ""),
    opcion_a: String(formData.get("opcion_a") ?? ""),
    opcion_b: String(formData.get("opcion_b") ?? ""),
    opcion_c: String(formData.get("opcion_c") ?? ""),
    opcion_d: String(formData.get("opcion_d") ?? ""),
    respuesta_correcta: String(formData.get("respuesta_correcta") ?? ""),
  };
}
