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
]);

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
  // onclick=, src=, href=, etc.) — con una única excepción: si el `style`
  // es exactamente `text-align: left|center|right|justify` (lo que pone
  // el botón de alineación), se conserva; cualquier otra cosa dentro de
  // `style=` se descarta igual que el resto.
  limpio = limpio.replace(
    /<([a-zA-Z0-9]+)(\s+[^>]*)?>/g,
    (_m, tag: string, attrs: string | undefined) => {
      const alineacion = attrs?.match(
        /style\s*=\s*"[^"]*text-align:\s*(left|center|right|justify)[^"]*"/i
      )?.[1];
      const styleSeguro = alineacion ? ` style="text-align: ${alineacion.toLowerCase()}"` : "";
      return `<${tag.toLowerCase()}${styleSeguro}>`;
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
