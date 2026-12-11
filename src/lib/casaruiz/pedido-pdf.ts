import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { folioPedido, type ItemPedido, type Pedido } from "./pedidos";
import { palabraUnidadVenta } from "./productos";

const MARGEN = 50;
const ANCHO = 612; // Letter
const ALTO = 792;
const ALTO_FILA = 20;

type PrecioPorProducto = Map<number, number>;

function formatoPrecio(precio: number): string {
  return precio.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

/** Construye el PDF de un pedido — lista de productos a reunir (sin
 * precios) o cotización para el cliente (con precios, si `precios` trae un
 * mapa idProducto → precio actual). Tablas dibujadas a mano con
 * drawText/drawLine: pdf-lib no tiene un componente de tabla nativo. */
export async function generarPdfPedido(pedido: Pedido, precios?: PrecioPorProducto): Promise<Uint8Array> {
  const items = (pedido.items as ItemPedido[] | null) ?? [];
  const conPrecios = Boolean(precios);

  const pdf = await PDFDocument.create();
  const fuente = await pdf.embedFont(StandardFonts.Helvetica);
  const fuenteBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([ANCHO, ALTO]);
  let y = ALTO - MARGEN;

  function nuevaPagina() {
    page = pdf.addPage([ANCHO, ALTO]);
    y = ALTO - MARGEN;
  }

  function texto(valor: string, x: number, tamano: number, bold = false, color = rgb(0, 0, 0)) {
    page.drawText(valor, { x, y, size: tamano, font: bold ? fuenteBold : fuente, color });
  }

  function linea(colorGris = 0.8) {
    page.drawLine({
      start: { x: MARGEN, y },
      end: { x: ANCHO - MARGEN, y },
      thickness: 0.75,
      color: rgb(colorGris, colorGris, colorGris),
    });
  }

  // ── Encabezado ────────────────────────────────────────────────────────
  texto("Casa Ruiz", MARGEN, 22, true);
  texto(conPrecios ? "Cotización" : "Pedido para preparar", ANCHO - MARGEN - 150, 14, true);
  y -= 20;
  texto(folioPedido(pedido.id_pedido), ANCHO - MARGEN - 150, 20, true, rgb(0.11, 0.3, 0.17));
  y -= 20;
  texto(
    `Fecha: ${new Date(pedido.created_at).toLocaleString("es-MX", { dateStyle: "long", timeStyle: "short" })}`,
    MARGEN,
    10
  );
  y -= 16;
  texto(`Contacto: ${pedido.contacto}`, MARGEN, 10);
  y -= 14;
  texto(`Negocio: ${pedido.negocio}`, MARGEN, 10);
  y -= 14;
  texto(`Teléfono: ${pedido.telefono}`, MARGEN, 10);
  if (pedido.nota) {
    y -= 14;
    texto(`Nota: ${pedido.nota}`, MARGEN, 10);
  }
  if (pedido.guia_despacho) {
    y -= 14;
    texto(`Guía de despacho: ${pedido.guia_despacho}`, MARGEN, 10);
  }
  y -= 10;
  linea();
  y -= 22;

  // ── Tabla ─────────────────────────────────────────────────────────────
  const colCantidad = MARGEN;
  const colUnidad = MARGEN + 50;
  const colProducto = MARGEN + 120;
  const colSku = conPrecios ? MARGEN + 300 : MARGEN + 340;
  const colPrecio = MARGEN + 380;
  const colSubtotal = MARGEN + 460;

  function encabezadoTabla() {
    texto("Cant.", colCantidad, 10, true);
    texto("Unidad", colUnidad, 10, true);
    texto("Producto", colProducto, 10, true);
    texto("SKU", colSku, 10, true);
    if (conPrecios) {
      texto("Precio", colPrecio, 10, true);
      texto("Subtotal", colSubtotal, 10, true);
    }
    y -= 8;
    linea();
    y -= ALTO_FILA;
  }

  encabezadoTabla();

  let total = 0;
  for (const it of items) {
    if (y < MARGEN + ALTO_FILA) {
      nuevaPagina();
      encabezadoTabla();
    }

    texto(String(it.cantidad), colCantidad, 10);
    texto(palabraUnidadVenta(it.unidadVenta, it.cantidad), colUnidad, 10);
    texto(it.nombre, colProducto, 10);
    texto(it.sku, colSku, 9, false, rgb(0.4, 0.4, 0.4));

    if (conPrecios) {
      const precioUnit = precios!.get(it.idProducto) ?? 0;
      const subtotal = precioUnit * it.cantidad;
      total += subtotal;
      texto(formatoPrecio(precioUnit), colPrecio, 10);
      texto(formatoPrecio(subtotal), colSubtotal, 10);
    }

    y -= ALTO_FILA;
  }

  y -= 6;
  linea();

  if (conPrecios) {
    y -= 24;
    texto("Total", colPrecio, 12, true);
    texto(formatoPrecio(total), colSubtotal, 12, true);
  }

  return pdf.save();
}
