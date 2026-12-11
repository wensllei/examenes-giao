import Link from "next/link";
import { ImportFormProductos } from "./import-form";

export default function ImportarProductosPage() {
  return (
    <div>
      <Link
        href="/casa-ruiz-x7f2k9/admin"
        className="mb-2 inline-block text-sm font-medium hover:underline"
        style={{ color: "hsl(var(--muted-foreground))" }}
      >
        ← Volver a productos
      </Link>
      <h1 className="font-display mb-6 text-2xl font-bold">Importar productos por Excel</h1>
      <ImportFormProductos />
    </div>
  );
}
