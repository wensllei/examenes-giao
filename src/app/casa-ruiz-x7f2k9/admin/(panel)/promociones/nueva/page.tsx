import Link from "next/link";
import { CampanaForm } from "../campana-form";
import { crearCampana } from "../actions";

export default function NuevaCampanaPage() {
  return (
    <div>
      <Link
        href="/casa-ruiz-x7f2k9/admin/promociones"
        className="mb-2 inline-block text-sm font-medium hover:underline"
        style={{ color: "hsl(var(--muted-foreground))" }}
      >
        ← Volver a promociones
      </Link>
      <h1 className="font-display mb-6 text-2xl font-bold">Nueva campaña</h1>
      <CampanaForm action={crearCampana} />
    </div>
  );
}
