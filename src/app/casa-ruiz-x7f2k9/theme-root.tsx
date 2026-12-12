"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme | null;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "casaruiz_theme";

// Corre como HTML crudo, antes de que React hidrate — así el tema elegido
// se aplica en el primer pintado y no hay parpadeo (mismo truco que usan
// next-themes / shadcn). Sin preferencia guardada, la web siempre arranca
// en modo claro (no sigue el tema del sistema operativo) — el oscuro es
// una elección explícita del visitante, con el botón de ThemeToggle.
const SCRIPT_SIN_PARPADEO = `
(function(){
  try {
    var t = localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
    if (t === "dark" || t === "light") {
      document.currentScript.parentElement.setAttribute("data-theme", t);
    }
  } catch (e) {}
})();
`;

export function ThemeRoot({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<Theme | null>(null);

  // Lee el tema real ya en el navegador (el script de arriba ya dejó el
  // atributo puesto si había una preferencia guardada) — sin nada
  // guardado, es "light" siempre, sin mirar el sistema operativo. Esto no
  // se calcula en el servidor a propósito, para no causar un mismatch de
  // hidratación con el atributo que el script ya haya podido cambiar.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const guardado = el.getAttribute("data-theme") as Theme | null;
    setTheme(guardado ?? "light");
  }, []);

  function toggle() {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      ref.current?.setAttribute("data-theme", next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // localStorage no disponible — el tema sigue funcionando, solo no persiste.
      }
      return next;
    });
  }

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      <div ref={ref} className={`casaruiz ${className}`}>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_SIN_PARPADEO }} />
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useCasaRuizTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useCasaRuizTheme debe usarse dentro de <ThemeRoot>");
  return ctx;
}

export function ThemeToggle({
  className = "btn btn-outline",
  style,
}: {
  className?: string;
  /** El ícono usa fill="currentColor", así que basta con fijar `color` aquí
   * para que texto e ícono cambien juntos (ej. en el navbar verde). */
  style?: React.CSSProperties;
}) {
  const { theme, toggle } = useCasaRuizTheme();
  const esOscuro = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      className={className}
      style={style}
      aria-label={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      {esOscuro ? (
        // Modo oscuro activo — luna, un solo trazo relleno (Heroicons
        // solid) en vez de mi primer intento con varios segmentos sueltos,
        // que en algunos navegadores no llegaba a pintarse.
        <svg viewBox="0 0 24 24" width="20" height="20" style={{ fill: "currentColor" }} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.7-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z"
          />
        </svg>
      ) : (
        // Modo claro activo — sol, mismo criterio: un solo trazo relleno.
        <svg viewBox="0 0 24 24" width="20" height="20" style={{ fill: "currentColor" }} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z"
          />
        </svg>
      )}
      <span>{esOscuro ? "Oscuro" : "Claro"}</span>
    </button>
  );
}
