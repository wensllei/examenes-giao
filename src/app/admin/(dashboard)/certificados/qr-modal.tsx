"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";

export type CertificadoQr = {
  id_certificado: number;
  prefijo: string;
  numero_serie: number;
};

/** Vista previa del QR de un certificado (500x550 — el QR más el código de
 * validación impreso debajo, vía /api/certificados/[id]/qr) + descarga en PNG. */
export function QrModal({
  certificado,
  onClose,
}: {
  certificado: CertificadoQr | null;
  onClose: () => void;
}) {
  if (!certificado) return null;

  const src = `/api/certificados/${certificado.id_certificado}/qr`;
  const nombreArchivo = `qr-${certificado.prefijo}-${String(certificado.numero_serie).padStart(3, "0")}.png`;

  return (
    <Dialog open onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-900/40" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
          <DialogTitle className="mb-4 text-base font-semibold text-slate-900">
            QR — {certificado.prefijo}-{String(certificado.numero_serie).padStart(3, "0")}
          </DialogTitle>

          <div className="flex flex-col items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt="Código QR de validación con su código impreso debajo"
              width={280}
              height={308}
              className="h-auto w-70 rounded-lg border border-slate-200"
            />
            <p className="text-center text-xs text-slate-400">
              Se imprime en el certificado físico. Al escanearlo, lleva a la
              validación pública — el código de verificación va impreso
              debajo por si alguien necesita escribirlo a mano.
            </p>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cerrar
            </button>
            <a
              href={src}
              download={nombreArchivo}
              className="rounded-lg bg-[#0d1b42] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#16295e]"
            >
              Descargar PNG
            </a>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
