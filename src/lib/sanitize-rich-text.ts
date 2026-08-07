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
  // onclick=, style=, src=, href=, etc.).
  limpio = limpio.replace(
    /<([a-zA-Z0-9]+)(\s+[^>]*)?>/g,
    (_m, tag: string) => `<${tag.toLowerCase()}>`
  );

  // 4. Cualquier etiqueta fuera de la lista blanca se quita, pero se
  // conserva su texto interior.
  limpio = limpio.replace(
    /<\/?([a-zA-Z0-9]+)>/g,
    (m, tag: string) => (ETIQUETAS_PERMITIDAS.has(tag.toLowerCase()) ? m : "")
  );

  return limpio;
}
