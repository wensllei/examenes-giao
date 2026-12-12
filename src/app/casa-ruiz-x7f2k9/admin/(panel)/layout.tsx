import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { idAdminActual } from "@/lib/casaruiz/admin-session";
import { cerrarSesionAdmin } from "../actions";
import { AdminShell } from "./admin-shell";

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
    <AdminShell nombreAdmin={admin?.nombre ?? null} cerrarSesion={cerrarSesionAdmin}>
      {children}
    </AdminShell>
  );
}
