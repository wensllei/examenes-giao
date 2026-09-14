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
// next-themes / shadcn). Sin preferencia guardada, se respeta el tema del
// sistema (la propia hoja de estilos ya trae la media query).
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

  // Determina el tema real (guardado o del sistema) ya en el navegador —
  // no se puede saber en el servidor, y evitar el mismatch de hidratación
  // es justo por lo que este valor no se usa para renderizar el
  // atributo data-theme en sí (eso lo hace el script de arriba).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const guardado = el.getAttribute("data-theme") as Theme | null;
    const actual = guardado ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(actual);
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

export function ThemeToggle({ className = "btn btn-outline h-9 w-9 p-0" }: { className?: string }) {
  const { theme, toggle } = useCasaRuizTheme();
  const esOscuro = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      className={className}
      aria-label={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={esOscuro ? "Modo claro" : "Modo oscuro"}
    >
      {esOscuro ? (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
        </svg>
      )}
    </button>
  );
}
