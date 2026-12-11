import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { idAdminActual } from "@/lib/casaruiz/admin-session";
import { cerrarSesionAdmin } from "../actions";
import { ThemeToggle } from "../../theme-root";
import { SidebarNav } from "./sidebar-nav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const idAdmin = await idAdminActual();
  if (idAdmin === null) {
    redirect("/casa-ruiz-x7f2k9/admin/login");
  }

  const supabase = createAdminClient();
  const { data: admin } = await supabase
    .from("casaruiz_admins")
    .select("nombre")
    .eq("id_admin", idAdmin)
    .maybeSingle();

  return (
    <div className="flex min-h-screen">
      <aside
        className="flex w-56 flex-shrink-0 flex-col border-r"
        style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
      >
        <Link href="/casa-ruiz-x7f2k9/admin" className="font-display border-b p-4 text-lg font-bold" style={{ borderColor: "hsl(var(--border))" }}>
          Casa Ruiz · Admin
        </Link>

        <SidebarNav />

        <div className="mt-auto flex flex-col gap-3 border-t p-3" style={{ borderColor: "hsl(var(--border))" }}>
          {admin?.nombre && (
            <p className="truncate px-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Sesión: <span className="font-medium" style={{ color: "hsl(var(--foreground))" }}>{admin.nombre}</span>
            </p>
          )}
          <Link href="/casa-ruiz-x7f2k9" target="_blank" className="text-sm font-medium hover:underline">
            Ver catálogo
          </Link>
          <ThemeToggle className="btn btn-outline w-full justify-center" />
          <form action={cerrarSesionAdmin}>
            <button type="submit" className="btn btn-outline w-full px-3 py-1.5 text-sm">
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-x-auto px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
