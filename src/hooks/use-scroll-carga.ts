"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Revela de a `paso` elementos conforme el usuario baja el scroll — para
 * listas ya cargadas por completo en el servidor (no pagina en la base de
 * datos, solo evita renderizar cientos de filas de una sola vez). Cuando
 * `total` cambia (ej. se aplicó un filtro/búsqueda), reinicia el conteo.
 */
export function useScrollCarga(total: number, paso = 20) {
  const [visibles, setVisibles] = useState(Math.min(paso, total));
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibles(Math.min(paso, total));
  }, [total, paso]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibles((v) => Math.min(v + paso, total));
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [total, paso]);

  return { visibles, sentinelRef };
}
