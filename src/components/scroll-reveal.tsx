"use client";

import { useScrollCarga } from "@/hooks/use-scroll-carga";

/**
 * Envuelve una lista ya renderizada (ej. `{items.map(...)}` desde un Server
 * Component) y solo muestra los primeros `paso` — al hacer scroll y
 * acercarse al final, revela `paso` más, hasta mostrarlos todos. Recibe los
 * elementos ya armados como children (no una función “render”, que no puede
 * cruzar de Server a Client Component), así que se usa igual que un
 * fragmento: `<ScrollReveal>{filas.map(f => <Fila key={f.id} .../>)}</ScrollReveal>`.
 *
 * `variant="tr"` se usa dentro de un <tbody> — un <div> ahí sería HTML
 * inválido (el navegador lo saca de la tabla y rompe el layout), así que el
 * "sentinel" que dispara la carga y el contador van envueltos en filas reales.
 */
export function ScrollReveal({
  children,
  paso = 20,
  variant = "div",
  colSpan,
  mostrarContador = true,
}: {
  children: React.ReactElement[];
  paso?: number;
  variant?: "div" | "tr";
  /** Requerido si variant="tr" — cuántas columnas tiene la tabla. */
  colSpan?: number;
  /** "N de M registros" debajo de la lista. */
  mostrarContador?: boolean;
}) {
  const { visibles, sentinelRef } = useScrollCarga(children.length, paso);
  const total = children.length;
  const faltan = visibles < total;

  const contadorTexto = `${Math.min(visibles, total)} de ${total} registro${total === 1 ? "" : "s"}`;

  if (variant === "tr") {
    return (
      <>
        {children.slice(0, visibles)}
        {faltan && (
          <tr aria-hidden>
            <td colSpan={colSpan} className="p-0">
              <div ref={sentinelRef} className="h-1 w-full" />
            </td>
          </tr>
        )}
        {mostrarContador && total > 0 && (
          <tr>
            <td colSpan={colSpan} className="px-4 py-2 text-xs text-slate-400">
              {contadorTexto}
            </td>
          </tr>
        )}
      </>
    );
  }

  return (
    <>
      {children.slice(0, visibles)}
      {faltan && <div ref={sentinelRef} aria-hidden className="h-1 w-full" />}
      {mostrarContador && total > 0 && (
        <p className="text-center text-xs text-slate-400">{contadorTexto}</p>
      )}
    </>
  );
}
