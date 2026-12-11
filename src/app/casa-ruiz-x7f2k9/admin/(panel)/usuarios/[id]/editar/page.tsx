import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { UsuarioForm } from "../../../usuario-form";
import { actualizarUsuarioAdmin } from "../../../../actions";

export default async function EditarUsuarioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idAdmin = Number(id);
  if (!Number.isInteger(idAdmin)) notFound();

  const supabase = createAdminClient();
  const { data: admin } = await supabase
    .from("casaruiz_admins")
    .select("*")
    .eq("id_admin", idAdmin)
    .maybeSingle();

  if (!admin) notFound();

  return (
    <div>
      <Link
        href="/casa-ruiz-x7f2k9/admin/usuarios"
        className="mb-2 inline-block text-sm font-medium hover:underline"
        style={{ color: "hsl(var(--muted-foreground))" }}
      >
        ← Volver a usuarios
      </Link>
      <h1 className="font-display mb-6 text-2xl font-bold">Editar usuario</h1>
      <UsuarioForm admin={admin} action={actualizarUsuarioAdmin.bind(null, idAdmin)} />
    </div>
  );
}
