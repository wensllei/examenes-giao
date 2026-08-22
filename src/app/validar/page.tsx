import Image from "next/image";
import { BuscarCertificado } from "./buscar-certificado";

export default function BuscarValidacionPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-2xl">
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
            <h1 className="mt-1 mb-6 text-center font-serif text-xl font-semibold uppercase tracking-wide text-slate-900">
              Validar un certificado
            </h1>

            <BuscarCertificado />
          </div>
        </div>
      </div>
    </div>
  );
}
