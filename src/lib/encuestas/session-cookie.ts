import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Identidad del respondiente de la encuesta — igual que exam/session-cookie.ts
// pero con su propio nombre/path (no se comparte con /examen: una persona
// podría estar en ambos flujos en el mismo navegador). Reutiliza
// EXAM_SESSION_SECRET (no hace falta un secreto nuevo, solo separa el
// namespace con el prefijo "encuesta.").

const COOKIE_NAME = "encuesta_session";

function sign(idSesion: number): string {
  const secret = process.env.EXAM_SESSION_SECRET;
  if (!secret) throw new Error("Falta EXAM_SESSION_SECRET en .env.local");
  const hmac = createHmac("sha256", secret)
    .update(`encuesta.${idSesion}`)
    .digest("hex");
  return `${idSesion}.${hmac}`;
}

function verify(value: string): number | null {
  const [idRaw, hmac] = value.split(".");
  if (!idRaw || !hmac) return null;

  const idSesion = Number(idRaw);
  if (!Number.isInteger(idSesion)) return null;

  const expected = sign(idSesion).split(".")[1];
  const a = Buffer.from(hmac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  return idSesion;
}

export async function setEncuestaSessionCookie(idSesion: number) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, sign(idSesion), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/encuesta",
  });
}

export async function getEncuestaSessionId(): Promise<number | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  if (!value) return null;
  return verify(value);
}

export async function clearEncuestaSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
