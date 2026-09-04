/**
 * Estado de un participante frente a su examen, en 3 categorías simples
 * (funnel: Pendiente -> Notificado -> Completado) — usado tanto por el
 * filtro de la tabla de participantes como por su exportación a Excel.
 */
export type EstadoParticipante = "pendiente" | "notificado" | "completado";

export const ESTADO_PARTICIPANTE_LABELS: Record<EstadoParticipante, string> = {
  pendiente: "Pendiente",
  notificado: "Notificado",
  completado: "Completado",
};

/** Solo necesita estos dos campos de la sesión más reciente del participante. */
export type SesionParaEstado = {
  completado: boolean;
  email_enviado: boolean;
} | null | undefined;

export function estadoParticipante(ultimaSesion: SesionParaEstado): EstadoParticipante {
  if (ultimaSesion?.completado) return "completado";
  if (ultimaSesion?.email_enviado) return "notificado";
  return "pendiente";
}
