import { redirect } from "next/navigation";
import { tieneSesionAdminCasaRuiz } from "@/lib/casaruiz/admin-session";
import { LoginForm } from "./login-form";

export default async function CasaRuizLoginPage() {
  if (await tieneSesionAdminCasaRuiz()) {
    redirect("/casa-ruiz-x7f2k9/admin");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4" style={{ background: "hsl(var(--muted))" }}>
      <div className="card w-full max-w-sm p-8">
        <h1 className="font-display text-center text-2xl font-bold">Casa Ruiz</h1>
        <p className="mt-1 text-center text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
          Panel de administración
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
