import Image from "next/image";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  folioCertificado,
  fechaEmisionActual,
  fechaVigenciaActual,
  cronologiaTexto,
  type CertificadoConEventos,
} from "@/lib/exam/certificados";

function formatFecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-MX", {
    dateStyle: "long",
    timeZone: "America/Mexico_City",
  });
}

// UUID válido (v1-v5, formato estándar) — evita una consulta inútil a
// Supabase si alguien mete cualquier texto en la URL.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ValidarCertificadoPage({
  params,
}: PageProps<"/validar/[codigo]">) {
  const { codigo } = await params;

  const supabase = createAdminClient();
  const { data: certificado } = UUID_RE.test(codigo)
    ? await supabase
        .from("certificados")
        .select(
          "*, certificaciones(nombre), certificado_eventos(*)"
        )
        .eq("codigo_validacion", codigo)
        .maybeSingle()
    : { data: null };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Image src="/logo.png" alt="INACIEP" width={200} height={52} priority />
        </div>

        <h1 className="mb-6 text-center text-lg font-semibold text-slate-900">
          Validación de certificado
        </h1>

        {!certificado ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-2xl">✕</p>
            <p className="mt-2 font-semibold text-red-700">
              Código de validación no reconocido
            </p>
            <p className="mt-1 text-sm text-red-600">
              Este código no corresponde a ningún certificado emitido por
              INACIEP. Si crees que esto es un error, contacta al equipo de
              INACIEP.
            </p>
          </div>
        ) : (
          (() => {
            const conEventos: CertificadoConEventos = {
              certificado,
              eventos: certificado.certificado_eventos ?? [],
            };
            const vigencia = fechaVigenciaActual(conEventos);
            const vencido = vigencia ? new Date(vigencia).getTime() < Date.now() : false;
            const valido = certificado.condicion && !vencido;

            return (
              <div className="flex flex-col gap-4">
                <div
                  className={`rounded-xl border p-4 text-center ${
                    valido
                      ? "border-emerald-200 bg-emerald-50"
                      : "border-red-200 bg-red-50"
                  }`}
                >
                  <p className="text-2xl">{valido ? "✓" : "✕"}</p>
                  <p
                    className={`mt-1 font-semibold ${
                      valido ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {valido
                      ? "Certificado válido"
                      : !certificado.condicion
                        ? "Certificado revocado"
                        : "Certificado vencido"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <dl className="grid grid-cols-1 gap-3 text-sm">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Nombre
                      </dt>
                      <dd className="font-semibold text-slate-900">
                        {certificado.nombre}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Certificación
                      </dt>
                      <dd className="text-slate-700">
                        {certificado.certificaciones?.nombre ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Folio
                      </dt>
                      <dd className="font-mono text-slate-700">
                        {folioCertificado(conEventos)}
                      </dd>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                          Fecha de emisión
                        </dt>
                        <dd className="text-slate-700">
                          {formatFecha(fechaEmisionActual(conEventos))}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                          Vigencia
                        </dt>
                        <dd className={vencido ? "font-medium text-red-600" : "text-slate-700"}>
                          {formatFecha(vigencia)}
                        </dd>
                      </div>
                    </div>
                    {conEventos.eventos.length > 1 && (
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                          Historial
                        </dt>
                        <dd className="text-xs text-slate-500">
                          {cronologiaTexto(conEventos)}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                <p className="text-center text-xs text-slate-400">
                  Validación emitida por INACIEP — Instituto de Alta Dirección
                  en Ciencias Empresariales y Patrimoniales.
                </p>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
