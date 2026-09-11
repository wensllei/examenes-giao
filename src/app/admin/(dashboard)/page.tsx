import Link from "next/link";

const secciones = [
  {
    nombre: "Certificaciones",
    descripcion:
      "Catálogo de certificaciones y sus bancos de preguntas. Entra a una para ver sus participantes certificados.",
    href: "/admin/certificaciones",
  },
  {
    nombre: "Bancos de preguntas",
    descripcion: "Preguntas multiple / verdadero-falso / texto libre.",
    href: "/admin/bancos",
  },
  {
    nombre: "Exámenes",
    descripcion:
      "Configuración, ventana de disponibilidad y pool de preguntas. Entra a un examen para ver sus participantes, credenciales y resultados.",
    href: "/admin/examenes",
  },
  {
    nombre: "Encuestas",
    descripcion:
      "Encuestas de satisfacción/servicio con link público y respuestas anónimas. Preguntas de texto, opción múltiple, escala, sí/no o imagen.",
    href: "/admin/encuestas",
  },
  {
    nombre: "Cursos",
    descripcion:
      "Diplomas en PDF generados automáticamente con el nombre de cada participante. Plantillas propias con picker visual, QR y validación pública opcional.",
    href: "/admin/cursos",
  },
];

export default function AdminHomePage() {
  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Panel de administración
      </h1>
      <p className="mb-8 text-sm text-slate-500">
        Gestión completa de bancos de preguntas, exámenes y participantes.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {secciones.map((s) => {
          const card = (
            <div className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300">
              <h2 className="mb-1 text-sm font-semibold text-slate-900">
                {s.nombre}
              </h2>
              <p className="text-sm text-slate-500">{s.descripcion}</p>
              {!s.href && (
                <p className="mt-2 text-xs font-medium text-slate-400">
                  Próximamente
                </p>
              )}
            </div>
          );

          return s.href ? (
            <Link key={s.nombre} href={s.href}>
              {card}
            </Link>
          ) : (
            <div key={s.nombre}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
