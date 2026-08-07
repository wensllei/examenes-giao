import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "./actions";
import { NavLinks } from "./nav-links";

export default async function DashboardLayout({
  children,
}: LayoutProps<"/admin">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // El middleware ya protege /admin/*, esto es defensa en profundidad
  // (por si el layout se renderiza sin haber pasado por el middleware).
  if (!user) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-350 flex-col gap-3 px-6 py-3">
          <div className="flex items-center justify-between">
            <Link href="/admin">
              <Image src="/logo.png" alt="INACIEP" width={140} height={36} />
            </Link>

            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-500">{user.email}</span>
              <Link
                href="/admin/seguridad"
                className="text-sm font-medium text-slate-500 hover:text-slate-700"
              >
                Seguridad
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Cerrar sesión
                </button>
              </form>
            </div>
          </div>

          <NavLinks />
        </div>
      </header>

      <main className="mx-auto max-w-350 px-6 py-8">{children}</main>
    </div>
  );
}
