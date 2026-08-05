import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { BancoForm } from "../../banco-form";
import { updateBanco } from "../../actions";

export default async function EditarBancoPage({
  params,
}: PageProps<"/admin/bancos/[id]/editar">) {
  await requireAdmin();
  const { id } = await params;

  const supabase = createAdminClient();
  const [{ data: banco }, { data: certificaciones }] = await Promise.all([
    supabase
      .from("bancos_preguntas")
      .select("*")
      .eq("id_banco", Number(id))
      .single(),
    supabase
      .from("certificaciones")
      .select("id_cert, nombre")
      .order("nombre", { ascending: true }),
  ]);

  if (!banco) notFound();

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Editar banco de preguntas
      </h1>
      <BancoForm
        banco={banco}
        certificaciones={certificaciones ?? []}
        action={updateBanco}
      />
    </div>
  );
}
