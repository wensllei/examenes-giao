import Link from "next/link";
import { UsuarioForm } from "../../usuario-form";
import { crearUsuarioAdmin } from "../../../actions";

export default function NuevoUsuarioPage() {
  return (
    <div>
      <Link
        href="/casa-ruiz-x7f2k9/admin/usuarios"
        className="mb-2 inline-block text-sm font-medium hover:underline"
        style={{ color: "hsl(var(--muted-foreground))" }}
      >
        ← Volver a usuarios
      </Link>
      <h1 className="font-display mb-6 text-2xl font-bold">Nuevo usuario</h1>
      <UsuarioForm action={crearUsuarioAdmin} />
    </div>
  );
}
