"use client";

import { createContext, useCallback, useContext, useState } from "react";

export type ConfirmOpciones = {
  titulo?: string;
  textoConfirmar?: string;
  /** Estilo rojo/destructivo en vez del azul marino de la marca. */
  peligroso?: boolean;
};

type PeticionConfirmar = {
  tipo: "confirm";
  mensaje: string;
  opciones?: ConfirmOpciones;
  resolver: (valor: boolean) => void;
};

type PeticionPrompt = {
  tipo: "prompt";
  mensaje: string;
  valorInicial: string;
  /** "password" enmascara el input — para pedir una contraseña de confirmación, ej. antes de completar un pedido. */
  tipoInput: "text" | "password";
  resolver: (valor: string | null) => void;
};

type Peticion = PeticionConfirmar | PeticionPrompt;

type ConfirmDialogContextValue = {
  peticion: Peticion | null;
  confirmar: (mensaje: string, opciones?: ConfirmOpciones) => Promise<boolean>;
  pedirTexto: (mensaje: string, valorInicial?: string, tipoInput?: "text" | "password") => Promise<string | null>;
  resolverConfirm: (valor: boolean) => void;
  resolverPrompt: (valor: string | null) => void;
};

const ConfirmDialogContext = createContext<ConfirmDialogContextValue | null>(null);

/**
 * Reemplazo de window.confirm/window.prompt con un modal real (Headless UI),
 * montado una sola vez en el layout raíz — igual patrón que <ToastProvider>.
 * Como el modal vive en un solo lugar del árbol, confirmar()/pedirTexto()
 * son promesas: quien las llama espera a que el usuario responda en el
 * modal antes de seguir.
 */
export function ConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const [peticion, setPeticion] = useState<Peticion | null>(null);

  const confirmar = useCallback((mensaje: string, opciones?: ConfirmOpciones) => {
    return new Promise<boolean>((resolve) => {
      setPeticion({ tipo: "confirm", mensaje, opciones, resolver: resolve });
    });
  }, []);

  const pedirTexto = useCallback((mensaje: string, valorInicial = "", tipoInput: "text" | "password" = "text") => {
    return new Promise<string | null>((resolve) => {
      setPeticion({ tipo: "prompt", mensaje, valorInicial, tipoInput, resolver: resolve });
    });
  }, []);

  const resolverConfirm = useCallback((valor: boolean) => {
    setPeticion((actual) => {
      if (actual?.tipo === "confirm") actual.resolver(valor);
      return null;
    });
  }, []);

  const resolverPrompt = useCallback((valor: string | null) => {
    setPeticion((actual) => {
      if (actual?.tipo === "prompt") actual.resolver(valor);
      return null;
    });
  }, []);

  return (
    <ConfirmDialogContext.Provider
      value={{ peticion, confirmar, pedirTexto, resolverConfirm, resolverPrompt }}
    >
      {children}
    </ConfirmDialogContext.Provider>
  );
}

export function useConfirmDialog() {
  const ctx = useContext(ConfirmDialogContext);
  if (!ctx) {
    throw new Error("useConfirmDialog debe usarse dentro de <ConfirmDialogProvider>");
  }
  return ctx;
}
