import { CertificacionForm } from "../certificacion-form";
import { createCertificacion } from "../actions";

export default function NuevaCertificacionPage() {
  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Nueva certificación
      </h1>
      <CertificacionForm action={createCertificacion} />
    </div>
  );
}
