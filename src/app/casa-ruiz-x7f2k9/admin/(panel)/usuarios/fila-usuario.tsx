"use client";

import Link from "next/link";
import { AccionBoton } from "@/components/accion-boton";
import { desactivarUsuarioAdmin, reactivarUsuarioAdmin } from "../../actions";
import type { AdminCasaRuiz } from "@/lib/casaruiz/admins";

export function FilaUsuario({ admin, esUsuarioActual }: { admin: AdminCasaRuiz; esUsuarioActual: boolean }) {
  return (
    <tr className="border-b last:border-0" style={{ borderColor: "hsl(var(--border))" }}>
      <td className="px-4 py-3">
        <p className="font-medium">
          {admin.nombre}
          {esUsuarioActual && (
            <span className="badge badge-accent ml-2" style={{ verticalAlign: "middle" }}>
              Tú
            </span>
          )}
        </p>
      </td>
      <td className="font-mono-data px-4 py-3 text-xs">{admin.usuario}</td>
      <td className="px-4 py-3">
        <span className={`badge ${admin.activo ? "badge-muted" : "badge-destructive"}`}>
          {admin.activo ? "Activo" : "Desactivado"}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/casa-ruiz-x7f2k9/admin/usuarios/${admin.id_admin}/editar`}
            className="text-sm font-medium hover:underline"
            style={{ color: "hsl(var(--primary))" }}
          >
            Editar
          </Link>
          {esUsuarioActual ? null : admin.activo ? (
            <AccionBoton
              action={desactivarUsuarioAdmin.bind(null, admin.id_admin)}
              label="Desactivar"
              pendingLabel="Desactivando…"
              confirmMessage={`¿Desactivar a "${admin.nombre}"? Dejará de poder entrar al admin.`}
              className="text-sm font-medium text-[hsl(var(--destructive))]"
              silencioso
            />
          ) : (
            <AccionBoton
              action={reactivarUsuarioAdmin.bind(null, admin.id_admin)}
              label="Reactivar"
              pendingLabel="Reactivando…"
              className="text-sm font-medium text-[hsl(var(--primary))]"
              silencioso
            />
          )}
        </div>
      </td>
    </tr>
  );
}
