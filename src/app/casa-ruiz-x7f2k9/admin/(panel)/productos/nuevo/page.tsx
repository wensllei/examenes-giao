import { ProductoForm } from "../../producto-form";
import { crearProducto } from "../../../actions";

export default function NuevoProductoPage() {
  return (
    <div>
      <h1 className="font-display mb-6 text-2xl font-bold">Nuevo producto</h1>
      <ProductoForm action={crearProducto} />
    </div>
  );
}
