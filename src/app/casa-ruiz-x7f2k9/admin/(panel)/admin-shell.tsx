"use client";

import { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../../theme-root";
import { SidebarNav } from "./sidebar-nav";

function ControlesSesion({
  nombreAdmin,
  cerrarSesion,
  onAction,
}: {
  nombreAdmin: string | null;
  cerrarSesion: () => Promise<void>;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 p-3">
      {nombreAdmin && (
        <p className="truncate px-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          Sesión: <span className="font-medium" style={{ color: "hsl(var(--foreground))" }}>{nombreAdmin}</span>
        </p>
      )}
      <Link href="/casa-ruiz-x7f2k9" target="_blank" className="text-sm font-medium hover:underline" onClick={onAction}>
        Ver catálogo
      </Link>
      <ThemeToggle className="btn btn-outline w-full justify-center" />
      <form action={cerrarSesion}>
        <button type="submit" className="btn btn-outline w-full px-3 py-1.5 text-sm">
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}

export function AdminShell({
  nombreAdmin,
  cerrarSesion,
  children,
}: {
  nombreAdmin: string | null;
  cerrarSesion: () => Promise<void>;
  children: React.ReactNode;
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);

  return (
    <div className="flex min-h-screen flex-col sm:flex-row">
      {/* Barra superior — solo en móvil, con el botón que abre/cierra el menú. */}
      <div
        className="flex items-center justify-between border-b p-3 sm:hidden"
        style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
      >
        <Link href="/casa-ruiz-x7f2k9/admin" className="font-display text-base font-bold">
          Casa Ruiz · Admin
        </Link>
        <button
          type="button"
          className="btn btn-outline h-9 w-9 p-0"
          onClick={() => setMenuAbierto((v) => !v)}
          aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuAbierto}
        >
          {menuAbierto ? (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Menú desplegable — solo en móvil, cuando está abierto. */}
      {menuAbierto && (
        <div
          className="border-b sm:hidden"
          style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
        >
          <SidebarNav onNavigate={() => setMenuAbierto(false)} />
          <div className="border-t" style={{ borderColor: "hsl(var(--border))" }}>
            <ControlesSesion nombreAdmin={nombreAdmin} cerrarSesion={cerrarSesion} onAction={() => setMenuAbierto(false)} />
          </div>
        </div>
      )}

      {/* Sidebar fija — solo desde `sm` hacia arriba. */}
      <aside
        className="hidden w-56 flex-shrink-0 flex-col border-r sm:flex"
        style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
      >
        <Link
          href="/casa-ruiz-x7f2k9/admin"
          className="font-display border-b p-4 text-lg font-bold"
          style={{ borderColor: "hsl(var(--border))" }}
        >
          Casa Ruiz · Admin
        </Link>
        <SidebarNav />
        <div className="mt-auto border-t" style={{ borderColor: "hsl(var(--border))" }}>
          <ControlesSesion nombreAdmin={nombreAdmin} cerrarSesion={cerrarSesion} />
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-x-auto px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
