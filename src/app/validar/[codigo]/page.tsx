import Image from "next/image";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  folioCertificado,
  fechaEmisionActual,
  fechaVigenciaActual,
  cronologiaTexto,
  type CertificadoConEventos,
} from "@/lib/exam/certificados";
import { verificarFirmaCertificado } from "@/lib/exam/firma-certificado";

function formatFecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-MX", {
    dateStyle: "long",
    timeZone: "America/Mexico_City",
  });
}

function formatFechaHoraConsulta() {
  return new Date().toLocaleString("es-MX", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  });
}

// UUID válido (v1-v5, formato estándar) — evita una consulta inútil a
// Supabase si alguien mete cualquier texto en la URL.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Dato({
  etiqueta,
  children,
  destacado,
  clase,
}: {
  etiqueta: string;
  children: React.ReactNode;
  destacado?: boolean;
  clase?: string;
}) {
  return (
    <div className="border-b border-slate-200 py-3 last:border-b-0">
      <dt className="font-serif text-[11px] uppercase tracking-[0.12em] text-slate-500">
        {etiqueta}
      </dt>
      <dd
        className={`mt-0.5 font-serif ${destacado ? "text-base font-semibold" : "text-sm"} ${clase ?? "text-slate-900"}`}
      >
        {children}
      </dd>
    </div>
  );
}

export default async function ValidarCertificadoPage({
  params,
}: PageProps<"/validar/[codigo]">) {
  const { codigo } = await params;

  const supabase = createAdminClient();
  const { data: certificado } = UUID_RE.test(codigo)
    ? await supabase
        .from("certificados")
        .select("*, certificaciones(nombre), certificado_eventos(*)")
        .eq("codigo_validacion", codigo)
        // Sin esto, certificado_eventos llega en orden arbitrario y
        // fechaVigenciaActual()/fechaEmisionActual() (que asumen que el
        // ÚLTIMO elemento es el más reciente) toman el evento equivocado.
        .order("fecha_emision", { ascending: true, foreignTable: "certificado_eventos" })
        .maybeSingle()
    : { data: null };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-2xl">
        {/* Doble borde estilo documento oficial */}
        <div className="rounded-sm border-4 border-double border-[#7a1730] bg-white p-1.5 shadow-lg">
          <div className="border border-slate-300 p-8 sm:p-10">
            <div className="mb-6 flex flex-col items-center gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:justify-center sm:gap-6">
              <Image src="/logo.png" alt="INACIEP" width={168} height={44} priority />
              <div className="hidden h-10 w-px bg-slate-300 sm:block" />
              <Image src="/logo-giao.png" alt="GIAO" width={190} height={37} priority />
            </div>

            <p className="text-center font-serif text-[11px] uppercase tracking-[0.25em] text-slate-500">
              Sistema de certificación
            </p>
            <h1 className="mt-1 text-center font-serif text-xl font-semibold uppercase tracking-wide text-slate-900">
              Validación de certificado
            </h1>

            {!certificado ? (
              <div className="mt-8 rounded-sm border border-red-300 bg-red-50 p-8 text-center">
                <p className="text-3xl">✕</p>
                <p className="mt-2 font-serif font-semibold text-red-800">
                  Código de validación no reconocido
                </p>
                <p className="mx-auto mt-2 max-w-sm text-sm text-red-700">
                  Este código no corresponde a ningún certificado emitido por
                  INACIEP/GIAO. Si crees que esto es un error, contacta al
                  equipo de INACIEP.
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
                const integridad = verificarFirmaCertificado(certificado, certificado.firma_integridad);

                return (
                  <div className="mt-6 flex flex-col gap-6">
                    {integridad === "alterada" && (
                      <div className="rounded-sm border border-amber-400 bg-amber-50 p-4 text-center">
                        <p className="font-serif text-sm font-semibold text-amber-800">
                          ⚠ Los datos de este registro no coinciden con su
                          firma original
                        </p>
                        <p className="mt-1 text-xs text-amber-700">
                          Puede haber sido modificado fuera de los canales
                          normales de INACIEP. Contacta al equipo antes de
                          confiar en este resultado.
                        </p>
                      </div>
                    )}

                    <div className="flex justify-center">
                      <div
                        className={`flex h-28 w-28 flex-col items-center justify-center rounded-full border-4 ${
                          valido
                            ? "border-emerald-700 text-emerald-700"
                            : "border-red-700 text-red-700"
                        }`}
                        style={{ transform: "rotate(-8deg)" }}
                      >
                        <span className="text-3xl leading-none">
                          {valido ? "✓" : "✕"}
                        </span>
                        <span className="mt-1 text-center font-serif text-[10px] font-bold uppercase leading-tight tracking-wide">
                          {valido
                            ? "Válido"
                            : !certificado.condicion
                              ? "Revocado"
                              : "Vencido"}
                        </span>
                      </div>
                    </div>

                    <dl className="px-2 sm:px-6">
                      <Dato etiqueta="Nombre del titular" destacado>
                        {certificado.nombre}
                      </Dato>
                      <Dato etiqueta="Certificación">
                        {certificado.certificaciones?.nombre ?? "—"}
                      </Dato>
                      <Dato etiqueta="Folio" clase="font-mono">
                        {folioCertificado(conEventos)}
                      </Dato>
                      <div className="grid grid-cols-2 gap-6">
                        <Dato etiqueta="Fecha de emisión">
                          {formatFecha(fechaEmisionActual(conEventos))}
                        </Dato>
                        <Dato
                          etiqueta="Vigente hasta"
                          clase={vencido ? "text-red-700 font-semibold" : "text-slate-900"}
                        >
                          {formatFecha(vigencia)}
                        </Dato>
                      </div>
                      {conEventos.eventos.length > 1 && (
                        <Dato etiqueta="Historial de recertificación" clase="text-slate-600">
                          <span className="text-xs">{cronologiaTexto(conEventos)}</span>
                        </Dato>
                      )}
                    </dl>

                    {integridad === "valida" && (
                      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-emerald-700">
                        <span aria-hidden>🔒</span>
                        Documento con firma de integridad verificada por
                        INACIEP
                      </p>
                    )}
                  </div>
                );
              })()
            )}

            <div className="mt-8 border-t border-slate-200 pt-4 text-center">
              <p className="font-serif text-xs text-slate-600">
                Validación emitida conjuntamente por{" "}
                <strong>INACIEP</strong> — Instituto de Alta Dirección en
                Ciencias Empresariales y Patrimoniales — y{" "}
                <strong>GIAO</strong> — Grupo de Investigación, Análisis y
                Opinión, Parlamento Abierto.
              </p>
              <p className="mt-2 text-[11px] text-slate-400">
                Documento de validación electrónica generado automáticamente.
                Consultado el {formatFechaHoraConsulta()}.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center">
          <Link
            href="/validar"
            className="text-xs font-medium text-slate-500 hover:text-slate-700 hover:underline"
          >
            ← Validar otro certificado
          </Link>
        </p>
      </div>
    </div>
  );
}
