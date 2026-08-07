import Image from "next/image";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { LoginForm } from "./login-form";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8 flex justify-center">
          <Image src="/logo.png" alt="INACIEP" width={220} height={57} priority />
        </div>
        {children}
      </div>
    </div>
  );
}

export default async function ExamenLoginPage({
  searchParams,
}: PageProps<"/examen/login">) {
  const { exam, token_prueba } = await searchParams;
  const supabase = createAdminClient();

  if (!exam) {
    const { data: examenesData } = await supabase
      .from("examenes")
      .select("id_exam, titulo, fecha_fin, certificaciones(nombre)")
      .eq("activo", true)
      .eq("modo_prueba", false)
      .order("fecha_inicio", { ascending: true });

    // No listar exámenes cuya ventana ya cerró — verlos en la lista invita
    // a entrar a algo que de todos modos va a rechazar.
    const ahoraLista = new Date();
    const examenes = (examenesData ?? []).filter(
      (e) => new Date(e.fecha_fin) >= ahoraLista
    );

    return (
      <Shell>
        <h1 className="mb-6 text-center text-lg font-semibold text-slate-900">
          Exámenes disponibles
        </h1>
        {!examenes || examenes.length === 0 ? (
          <p className="text-center text-sm text-slate-500">
            No hay exámenes disponibles por el momento.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {examenes.map((e) => (
              <li key={e.id_exam}>
                <Link
                  href={`/examen/login?exam=${e.id_exam}`}
                  className="block rounded-lg border border-slate-200 px-4 py-3 text-sm transition hover:border-[#0d1b42] hover:bg-slate-50"
                >
                  <div className="font-medium text-slate-900">{e.titulo}</div>
                  {e.certificaciones?.nombre && (
                    <div className="text-xs text-slate-400">
                      {e.certificaciones.nombre}
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Shell>
    );
  }

  const idExam = Number(exam);
  const { data: examen } = await supabase
    .from("examenes")
    .select("id_exam, titulo, activo, modo_prueba, token_prueba, fecha_fin")
    .eq("id_exam", idExam)
    .maybeSingle();

  const tokenValido =
    !!examen?.modo_prueba &&
    !!examen?.token_prueba &&
    !!token_prueba &&
    examen.token_prueba === token_prueba;

  // El token de modo prueba se salta también el cierre de fecha — es
  // justamente para poder probar el examen fuera de su ventana pública.
  const ventanaVencida =
    !!examen && !tokenValido && new Date() > new Date(examen.fecha_fin);

  const visible = !!examen && (examen.activo || tokenValido) && !ventanaVencida;

  if (!visible) {
    return (
      <Shell>
        <p className="text-center text-sm text-slate-500">
          {ventanaVencida
            ? "La ventana para presentar este examen ya cerró."
            : "Este examen no está disponible."}
        </p>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="mb-1 text-center text-lg font-semibold text-slate-900">
        {examen.titulo}
      </h1>
      <p className="mb-6 text-center text-sm text-slate-500">
        Ingresa con el usuario y contraseña que recibiste por correo.
      </p>
      <LoginForm idExam={examen.id_exam} />
    </Shell>
  );
}
