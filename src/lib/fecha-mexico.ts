/**
 * Conversión entre el valor de un <input type="datetime-local"> y un ISO en
 * UTC (lo que se guarda en Supabase), fijando siempre "America/Mexico_City"
 * como la zona horaria del valor que el admin escribe/ve — sin importar en
 * qué zona horaria corra el servidor (Vercel corre en UTC) ni la del
 * navegador del admin.
 *
 * Bug que esto corrige: antes se usaba `new Date(datetimeLocal)` dentro de
 * un Server Action, que interpreta el string como hora LOCAL DEL SERVIDOR
 * (UTC en Vercel), no como hora de Ciudad de México. Un admin escribiendo
 * "24/08/2026 00:01" (con la intención de que sea 00:01 en México) quedaba
 * guardado como 00:01 UTC — 6 horas antes de lo que debía ser — y al
 * mostrarlo de vuelta se veía como "23/08/2026 18:01".
 */

const ZONA = "America/Mexico_City";

/** Offset (en minutos) de `zona` respecto a UTC, en el instante `utcMs` dado. */
function offsetMinutosEnZona(utcMs: number, zona: string): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));

  const valor = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value ?? "0");

  const comoUtc = Date.UTC(
    valor("year"),
    valor("month") - 1,
    valor("day"),
    valor("hour"),
    valor("minute"),
    valor("second")
  );
  return (comoUtc - utcMs) / 60_000;
}

/**
 * Valor de <input type="datetime-local"> (ej. "2026-08-24T00:01"), tratado
 * como hora de pared en Ciudad de México -> ISO en UTC para guardar en DB.
 * Usar solo en Server Actions (nunca depende de la zona del navegador).
 */
export function datetimeLocalMexicoAUtcIso(datetimeLocal: string): string | null {
  if (!datetimeLocal) return null;
  const [fecha, hora] = datetimeLocal.split("T");
  if (!fecha || !hora) return null;

  const [anio, mes, dia] = fecha.split("-").map(Number);
  const [horaN, minuto] = hora.split(":").map(Number);
  if ([anio, mes, dia, horaN, minuto].some((n) => Number.isNaN(n))) return null;

  // Instante de referencia (arbitrario) para averiguar el offset real de
  // México en esa fecha; luego se corrige por ese offset.
  const referencia = Date.UTC(anio, mes - 1, dia, horaN, minuto);
  const offset = offsetMinutosEnZona(referencia, ZONA);
  const d = new Date(referencia - offset * 60_000);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * ISO en UTC (de la DB) -> valor de <input type="datetime-local"> mostrando
 * la hora de pared en Ciudad de México — sin importar la zona horaria del
 * navegador del admin.
 */
export function isoADatetimeLocalMexico(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";

  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONA,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(d);

  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "00";
  return `${valor("year")}-${valor("month")}-${valor("day")}T${valor("hour")}:${valor("minute")}`;
}

/**
 * ISO en UTC -> { fecha, hora } por separado, para alimentar un
 * <input type="date"> y un <select> de hora como dos campos independientes
 * en vez de un único <input type="datetime-local">.
 */
export function isoAFechaYHoraMexico(iso: string | null | undefined): {
  fecha: string;
  hora: string;
} {
  const combinado = isoADatetimeLocalMexico(iso);
  const [fecha, hora] = combinado.split("T");
  return { fecha: fecha ?? "", hora: hora ?? "" };
}

/** Junta fecha ("2026-08-24") + hora ("00:30") en el formato que espera
 * `datetimeLocalMexicoAUtcIso` ("2026-08-24T00:30"). */
export function combinarFechaYHora(fecha: string, hora: string): string {
  if (!fecha || !hora) return "";
  return `${fecha}T${hora}`;
}

/**
 * "00:00", "00:30", "01:00", ... "23:30" — opciones para el <select> de
 * hora, en saltos de 30 minutos.
 *
 * Se usa <select> en vez de <input type="time" step={1800}> porque el
 * `step` de ese input solo se aplica al validar (redondea al guardar), no
 * restringe lo que se puede scrollear/escribir en el widget — en Safari el
 * picker nativo sí respeta el step visualmente, pero en Chrome/Firefox el
 * spinner de minutos sigue dejando elegir 00,01,02...59. El <select> es la
 * única forma de garantizar, en todos los navegadores, que solo existan
 * esas opciones.
 */
export function opcionesHoraCada30Min(): string[] {
  const opciones: string[] = [];
  for (let min = 0; min < 24 * 60; min += 30) {
    const h = String(Math.floor(min / 60)).padStart(2, "0");
    const m = String(min % 60).padStart(2, "0");
    opciones.push(`${h}:${m}`);
  }
  return opciones;
}
