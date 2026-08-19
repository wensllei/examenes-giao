import { requireAdmin } from "@/lib/supabase/require-admin";
import { EncuestaForm } from "../encuesta-form";
import { createEncuesta } from "../actions";

export default async function NuevaEncuestaPage() {
  await requireAdmin();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-slate-900">Nueva encuesta</h1>
      <EncuestaForm action={createEncuesta} />
    </div>
  );
}
