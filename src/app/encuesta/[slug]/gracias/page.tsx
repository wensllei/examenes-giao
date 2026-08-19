import Image from "next/image";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { RichTextContent } from "@/components/rich-text/rich-text-content";

export default async function GraciasEncuestaPage({
  params,
}: PageProps<"/encuesta/[slug]/gracias">) {
  const { slug } = await params;

  const supabase = createAdminClient();
  const { data: encuesta } = await supabase
    .from("encuestas")
    .select("titulo, mensaje_fin")
    .eq("slug", slug)
    .single();

  if (!encuesta) notFound();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mb-6 flex justify-center">
          <Image src="/logo.png" alt="INACIEP" width={200} height={52} priority />
        </div>
        <h1 className="mb-2 text-lg font-semibold text-slate-900">
          ¡Gracias por tu respuesta!
        </h1>
        <RichTextContent html={encuesta.mensaje_fin} className="text-sm text-slate-600" />
      </div>
    </div>
  );
}
