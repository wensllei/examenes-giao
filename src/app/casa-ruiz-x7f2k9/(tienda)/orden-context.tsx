"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type ItemOrden = {
  idProducto: number;
  sku: string;
  nombre: string;
  imagenUrl: string | null;
  unidadVenta: string;
  cantidad: number;
};

type OrdenContextValue = {
  items: ItemOrden[];
  agregar: (item: Omit<ItemOrden, "cantidad">, cantidad?: number) => void;
  quitar: (idProducto: number) => void;
  cambiarCantidad: (idProducto: number, cantidad: number) => void;
  vaciar: () => void;
  totalItems: number;
  abierto: boolean;
  abrirOrden: () => void;
  cerrarOrden: () => void;
};

const OrdenContext = createContext<OrdenContextValue | null>(null);
const STORAGE_KEY = "casaruiz_orden";

export function OrdenProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ItemOrden[]>([]);
  const [listo, setListo] = useState(false);
  const [abierto, setAbierto] = useState(false);

  // Carga inicial desde localStorage — deliberadamente después del montaje
  // (no en el render ni en el initializer de useState) para que el primer
  // render del cliente coincida con el HTML del servidor (que siempre
  // arranca vacío) y no haya mismatch de hidratación; la orden real
  // aparece un instante después, ya en el navegador.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza con localStorage (sistema externo), justo el caso que la regla permite
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // localStorage no disponible o corrupto — la orden arranca vacía.
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // silencioso — la orden sigue funcionando en memoria aunque no persista
    }
  }, [items, listo]);

  const value = useMemo<OrdenContextValue>(() => {
    const totalItems = items.reduce((acc, it) => acc + it.cantidad, 0);

    return {
      items,
      totalItems,
      abierto,
      abrirOrden: () => setAbierto(true),
      cerrarOrden: () => setAbierto(false),
      agregar: (item, cantidad = 1) => {
        setItems((prev) => {
          const existente = prev.find((it) => it.idProducto === item.idProducto);
          if (existente) {
            return prev.map((it) =>
              it.idProducto === item.idProducto ? { ...it, cantidad: it.cantidad + cantidad } : it
            );
          }
          return [...prev, { ...item, cantidad }];
        });
      },
      quitar: (idProducto) => {
        setItems((prev) => prev.filter((it) => it.idProducto !== idProducto));
      },
      cambiarCantidad: (idProducto, cantidad) => {
        setItems((prev) => {
          if (cantidad <= 0) return prev.filter((it) => it.idProducto !== idProducto);
          return prev.map((it) => (it.idProducto === idProducto ? { ...it, cantidad } : it));
        });
      },
      vaciar: () => setItems([]),
    };
  }, [items, abierto]);

  return <OrdenContext.Provider value={value}>{children}</OrdenContext.Provider>;
}

export function useOrden() {
  const ctx = useContext(OrdenContext);
  if (!ctx) throw new Error("useOrden debe usarse dentro de <OrdenProvider>");
  return ctx;
}
