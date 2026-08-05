"use client";

import { useEffect, useRef, useState } from "react";
import { finalizarPorTiempo } from "./actions";

export function Timer({ segundosIniciales }: { segundosIniciales: number }) {
  const [restante, setRestante] = useState(segundosIniciales);
  const disparado = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setRestante((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (restante <= 0 && !disparado.current) {
      disparado.current = true;
      finalizarPorTiempo();
    }
  }, [restante]);

  const minutos = Math.floor(restante / 60);
  const segundos = restante % 60;
  const critico = restante <= 60;

  return (
    <div
      className={`rounded-lg px-3 py-1.5 text-sm font-semibold tabular-nums ${
        critico
          ? "animate-pulse bg-red-100 text-red-700"
          : "bg-slate-100 text-slate-700"
      }`}
    >
      {String(minutos).padStart(2, "0")}:{String(segundos).padStart(2, "0")}
    </div>
  );
}
