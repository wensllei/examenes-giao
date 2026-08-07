import { sanitizeRichText } from "@/lib/sanitize-rich-text";

/** Muestra el HTML guardado por <RichTextField> (negrita/viñetas), saneado. */
export function RichTextContent({
  html,
  className = "",
}: {
  html: string | null | undefined;
  className?: string;
}) {
  const seguro = sanitizeRichText(html);
  if (!seguro.trim()) return null;

  return (
    <div
      className={`[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-0.5 [&_strong]:font-semibold [&_b]:font-semibold ${className}`}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: seguro }}
    />
  );
}
