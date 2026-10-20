/**
 * Catálogo de tipografías para diplomas — separado de generar-diploma.ts
 * a propósito: ese archivo importa `node:fs`/`pdf-lib` (solo servidor), y
 * los formularios/picker (client components) necesitan esta lista para
 * poblar un <select> sin arrastrar esas dependencias al bundle del
 * navegador (Turbopack falla el build si un client component termina
 * importando, aunque sea indirectamente, un módulo con `node:fs`).
 */
export type FuenteId = "helvetica" | "times_roman" | "eb_garamond" | "montserrat" | "jost" | "custom";

export const FUENTES: { id: FuenteId; label: string }[] = [
  { id: "eb_garamond", label: "EB Garamond (serif elegante)" },
  { id: "times_roman", label: "Times New Roman (serif clásica)" },
  { id: "helvetica", label: "Helvetica (sans genérica)" },
  { id: "montserrat", label: "Montserrat (sans moderna)" },
  { id: "jost", label: "Jost (geométrica moderna)" },
  { id: "custom", label: "Personalizada (Google Fonts)" },
];
