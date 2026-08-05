import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Identidad del participante durante el examen — no usan Supabase Auth,
// esto hace las veces del $_SESSION de PHP en GIAO v8. Cookie httpOnly con
// el id_sesion firmado (HMAC) para que no se pueda falsificar/editar desde
// el navegador e impersonar la sesión de otro participante.

const COOKIE_NAME = "exam_session";

function sign(idSesion: number): string {
  const secret = process.env.EXAM_SESSION_SECRET;
  if (!secret) throw new Error("Falta EXAM_SESSION_SECRET en .env.local");
  const hmac = createHmac("sha256", secret).update(String(idSesion)).digest("hex");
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

export async function setExamSessionCookie(idSesion: number) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, sign(idSesion), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/examen",
    // Sin maxAge: cookie de sesión (se borra al cerrar el navegador), igual
    // que el $_SESSION de PHP. El propio examen tiene su límite de tiempo.
  });
}

export async function getExamSessionId(): Promise<number | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  if (!value) return null;
  return verify(value);
}

export async function clearExamSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
