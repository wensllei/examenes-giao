import Image from "next/image";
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

  // Sin id de examen en la URL no se muestra ningún directorio/listado
  // público — cada participante real llega por el link con ?exam=ID que le
  // manda su correo de credenciales. Un listado abierto exponía el nombre
  // de TODOS los exámenes activos (de cualquier cliente/cohorte) a
  // cualquier visitante anónimo, incluyendo a alguien que acaba de terminar
  // el suyo y le da "Salir".
  if (!exam) {
    return (
      <Shell>
        <p className="text-center text-sm text-slate-500">
          Para acceder a tu evaluación, usa el link que recibiste por correo
          electrónico.
        </p>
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
