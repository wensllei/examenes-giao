import { redirect } from "next/navigation";
import Link from "next/link";
import { tieneSesionAdminCasaRuiz } from "@/lib/casaruiz/admin-session";
import { cerrarSesionAdmin } from "../actions";
import { ThemeToggle } from "../../theme-root";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await tieneSesionAdminCasaRuiz())) {
    redirect("/casa-ruiz-x7f2k9/admin/login");
  }

  return (
    <div className="min-h-screen">
      <header className="border-b" style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}>
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/casa-ruiz-x7f2k9/admin" className="font-display text-lg font-bold">
            Casa Ruiz · Admin
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/casa-ruiz-x7f2k9" target="_blank" className="text-sm font-medium hover:underline">
              Ver catálogo
            </Link>
            <ThemeToggle />
            <form action={cerrarSesionAdmin}>
              <button type="submit" className="btn btn-outline px-3 py-1.5 text-sm">
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
