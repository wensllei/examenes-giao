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
      className={`[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-0.5 [&_strong]:font-semibold [&_b]:font-semibold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_a]:text-blue-600 [&_a]:underline [&_a]:font-medium ${className}`}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: seguro }}
    />
  );
}
