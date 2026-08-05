"use server";

import { redirect } from "next/navigation";
import { clearExamSessionCookie } from "@/lib/exam/session-cookie";

export async function salir() {
  await clearExamSessionCookie();
  redirect("/examen/login");
}
