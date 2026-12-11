import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { idAdminActual } from "@/lib/casaruiz/admin-session";
import { FilaUsuario } from "./fila-usuario";

export const dynamic = "force-dynamic";

export default async function AdminUsuariosPage() {
  const idActual = await idAdminActual();
  const supabase = createAdminClient();
  const { data: admins } = await supabase
    .from("casaruiz_admins")
    .select("*")
    .order("activo", { ascending: false })
    .order("nombre", { ascending: true });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Usuarios</h1>
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {admins?.length ?? 0} cuenta(s) de administrador.
          </p>
        </div>
        <Link href="/casa-ruiz-x7f2k9/admin/usuarios/nuevo" className="btn btn-primary">
          + Nuevo usuario
        </Link>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: "hsl(var(--border))" }}>
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Usuario</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {(admins ?? []).map((admin) => (
              <FilaUsuario key={admin.id_admin} admin={admin} esUsuarioActual={admin.id_admin === idActual} />
            ))}
            {(admins?.length ?? 0) === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center" style={{ color: "hsl(var(--muted-foreground))" }}>
                  Aún no hay usuarios.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
