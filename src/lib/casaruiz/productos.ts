import type { Tables } from "@/lib/supabase/database.types";

export type Producto = Tables<"casaruiz_productos">;

export const CATEGORIAS_CASARUIZ = [
  "Abarrotes",
  "Bebidas",
  "Hierbas y Especias",
] as const;

/** Clasificaciones sugeridas por categoría, para el <select> del admin —
 * no es una lista cerrada a nivel de base de datos, solo ayuda a mantener
 * el catálogo consistente. */
export const CLASIFICACIONES_CASARUIZ: Record<string, string[]> = {
  Abarrotes: ["Leguminosas", "Granos", "Enlatados"],
  Bebidas: ["Refrescos", "Aguas minerales", "Jugos"],
  "Hierbas y Especias": ["Infusiones", "Chiles secos", "Condimentos"],
};

export function formatoPrecio(precio: number): string {
  return precio.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export const UNIDADES_VENTA = [
  { valor: "unidad", etiqueta: "Por unidad" },
  { valor: "kg", etiqueta: "Por kilo" },
  { valor: "lb", etiqueta: "Por libra" },
] as const;

export type UnidadVenta = (typeof UNIDADES_VENTA)[number]["valor"];

/** Cómo mostrar el precio según la unidad de venta — "$3.99 c/u",
 * "$3.99 / kg", "$3.99 / lb". */
export function sufijoUnidadVenta(unidad: string): string {
  if (unidad === "kg") return "/ kg";
  if (unidad === "lb") return "/ lb";
  return "c/u";
}
