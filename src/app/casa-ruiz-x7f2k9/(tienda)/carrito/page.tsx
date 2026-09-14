import { redirect } from "next/navigation";

// El carrito ahora vive como panel lateral (ver carrito-panel.tsx), no como
// página aparte — esta ruta queda solo por si algún link viejo apunta aquí.
export default function CarritoPageRedirect() {
  redirect("/casa-ruiz-x7f2k9");
}
