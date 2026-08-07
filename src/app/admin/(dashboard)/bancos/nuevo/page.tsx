import { requireAdmin } from "@/lib/supabase/require-admin";
import { BancoForm } from "../banco-form";
import { createBanco } from "../actions";

export default async function NuevoBancoPage() {
  await requireAdmin();

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Nuevo banco de preguntas
      </h1>
      <BancoForm action={createBanco} />
    </div>
  );
}
