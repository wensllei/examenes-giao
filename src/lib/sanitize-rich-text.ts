/**
 * Sanitizador mínimo por lista blanca para el HTML que produce
 * <RichTextField> (negrita/viñetas vía contentEditable). No es para HTML
 * arbitrario de terceros — el contenido siempre lo escribe un admin
 * autenticado — pero igual se limpia por si algo raro se pega desde otro
 * sitio (ej. copiar/pegar texto con estilos o un <script> incrustado).
 */
const ETIQUETAS_PERMITIDAS = new Set([
  "b",
  "strong",
  "i",
  "em",
  "u",
  "ul",
  "ol",
  "li",
  "br",
  "div",
  "p",
  "span",
  "h2",
  "h3",
  "a",
]);

// Esquemas de URL seguros para href — bloquea javascript:, data:, vbscript:,
// etc. (el vector clásico de XSS vía enlaces).
const ESQUEMA_SEGURO = /^(https?:|mailto:)/i;

export function sanitizeRichText(html: string | null | undefined): string {
  if (!html) return "";

  let limpio = html;

  // 1. Bloques peligrosos fuera, con todo y contenido.
  limpio = limpio.replace(
    /<(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi,
    ""
  );

  // 2. Comentarios HTML fuera.
  limpio = limpio.replace(/<!--[\s\S]*?-->/g, "");

  // 3. Despoja todos los atributos de cualquier etiqueta (nada de
  // onclick=, src=, etc.) — con dos excepciones controladas:
  //  - `style="text-align: left|center|right|justify"` (botón de alineación).
  //  - `href` de un <a>, solo si es http(s)/mailto — nunca javascript:/data:
  //    (el resto de atributos del <a>, como target/rel, se agregan fijos
  //    abajo, no se toman del HTML de entrada).
  limpio = limpio.replace(
    /<([a-zA-Z0-9]+)(\s+[^>]*)?>/g,
    (_m, tagRaw: string, attrs: string | undefined) => {
      const tag = tagRaw.toLowerCase();

      if (tag === "a") {
        const href = attrs?.match(/href\s*=\s*"([^"]*)"/i)?.[1];
        if (href && ESQUEMA_SEGURO.test(href.trim())) {
          return `<a href="${href.trim()}" target="_blank" rel="noopener noreferrer">`;
        }
        return "<a>"; // href ausente o con esquema no permitido — se queda como texto plano funcional
      }

      const alineacion = attrs?.match(
        /style\s*=\s*"[^"]*text-align:\s*(left|center|right|justify)[^"]*"/i
      )?.[1];
      const styleSeguro = alineacion ? ` style="text-align: ${alineacion.toLowerCase()}"` : "";
      return `<${tag}${styleSeguro}>`;
    }
  );

  // 4. Cualquier etiqueta fuera de la lista blanca se quita, pero se
  // conserva su texto interior.
  limpio = limpio.replace(
    /<\/?([a-zA-Z0-9]+)>/g,
    (m, tag: string) => (ETIQUETAS_PERMITIDAS.has(tag.toLowerCase()) ? m : "")
  );

  return limpio;
}
