"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type ItemCarrito = {
  idProducto: number;
  sku: string;
  nombre: string;
  precio: number;
  imagenUrl: string | null;
  cantidad: number;
};

type CarritoContextValue = {
  items: ItemCarrito[];
  agregar: (item: Omit<ItemCarrito, "cantidad">, cantidad?: number) => void;
  quitar: (idProducto: number) => void;
  cambiarCantidad: (idProducto: number, cantidad: number) => void;
  vaciar: () => void;
  totalItems: number;
  totalPrecio: number;
  abierto: boolean;
  abrirCarrito: () => void;
  cerrarCarrito: () => void;
};

const CarritoContext = createContext<CarritoContextValue | null>(null);
const STORAGE_KEY = "casaruiz_carrito";

export function CarritoProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [listo, setListo] = useState(false);
  const [abierto, setAbierto] = useState(false);

  // Carga inicial desde localStorage — deliberadamente después del montaje
  // (no en el render ni en el initializer de useState) para que el primer
  // render del cliente coincida con el HTML del servidor (que siempre
  // arranca vacío) y no haya mismatch de hidratación; el carrito real
  // aparece un instante después, ya en el navegador.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza con localStorage (sistema externo), justo el caso que la regla permite
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // localStorage no disponible o corrupto — el carrito arranca vacío.
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // silencioso — el carrito sigue funcionando en memoria aunque no persista
    }
  }, [items, listo]);

  const value = useMemo<CarritoContextValue>(() => {
    const totalItems = items.reduce((acc, it) => acc + it.cantidad, 0);
    const totalPrecio = items.reduce((acc, it) => acc + it.cantidad * it.precio, 0);

    return {
      items,
      totalItems,
      totalPrecio,
      abierto,
      abrirCarrito: () => setAbierto(true),
      cerrarCarrito: () => setAbierto(false),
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

  return <CarritoContext.Provider value={value}>{children}</CarritoContext.Provider>;
}

export function useCarrito() {
  const ctx = useContext(CarritoContext);
  if (!ctx) throw new Error("useCarrito debe usarse dentro de <CarritoProvider>");
  return ctx;
}
