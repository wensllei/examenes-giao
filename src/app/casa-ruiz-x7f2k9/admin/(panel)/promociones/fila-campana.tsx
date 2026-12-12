"use client";

import Link from "next/link";
import { AccionBoton } from "@/components/accion-boton";
import { desactivarCampana, reactivarCampana } from "./actions";
import { etiquetaEstadoCampana, type Campana } from "@/lib/casaruiz/campanas";

const ESTILO_BADGE: Record<string, string> = {
  Vigente: "badge-accent",
  Próxima: "badge-muted",
  Finalizada: "badge-muted",
  Desactivada: "badge-destructive",
};

export function FilaCampana({ campana, totalProductos }: { campana: Campana; totalProductos: number }) {
  const estado = etiquetaEstadoCampana(campana);

  return (
    <tr className="border-b last:border-0" style={{ borderColor: "hsl(var(--border))" }}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-14 flex-shrink-0 overflow-hidden rounded-md" style={{ background: "hsl(var(--muted))" }}>
            {campana.imagen_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={campana.imagen_url} alt={campana.nombre} className="h-full w-full object-cover" />
            )}
          </div>
          <p className="font-medium">{campana.nombre}</p>
        </div>
      </td>
      <td className="font-mono-data px-4 py-3 text-xs">
        {campana.fecha_inicio} → {campana.fecha_fin}
      </td>
      <td className="px-4 py-3 text-xs">{totalProductos} producto(s)</td>
      <td className="px-4 py-3">
        <span className={`badge ${ESTILO_BADGE[estado] ?? "badge-muted"}`}>{estado}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/casa-ruiz-x7f2k9/admin/promociones/${campana.id_campana}/editar`}
            className="text-sm font-medium hover:underline"
            style={{ color: "hsl(var(--primary))" }}
          >
            Editar
          </Link>
          {campana.activa ? (
            <AccionBoton
              action={desactivarCampana.bind(null, campana.id_campana)}
              label="Desactivar"
              pendingLabel="Desactivando…"
              confirmMessage={`¿Desactivar "${campana.nombre}"? Dejará de mostrarse en el catálogo público.`}
              className="text-sm font-medium text-[hsl(var(--destructive))]"
              silencioso
            />
          ) : (
            <AccionBoton
              action={reactivarCampana.bind(null, campana.id_campana)}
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
