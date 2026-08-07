import Image from "next/image";
import { VerificarForm } from "./verificar-form";

export default function VerificarMfaPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8 flex justify-center">
          <Image
            src="/logo.png"
            alt="INACIEP"
            width={220}
            height={57}
            priority
          />
        </div>

        <h1 className="mb-1 text-center text-lg font-semibold text-slate-900">
          Verificación en dos pasos
        </h1>
        <p className="mb-6 text-center text-sm text-slate-500">
          Ingresa el código de 6 dígitos de tu app de autenticación.
        </p>

        <VerificarForm />
      </div>
    </div>
  );
}
