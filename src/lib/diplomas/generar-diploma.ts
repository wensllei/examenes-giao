import { PDFDocument, StandardFonts, rgb, degrees, type PDFFont, type PDFPage, type Color } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import fs from "node:fs";
import path from "node:path";
import type { FuenteId } from "./fuentes";

export type { FuenteId } from "./fuentes";
export { FUENTES } from "./fuentes";

export type Alineacion = "izquierda" | "centro" | "derecha" | "justificado";

/** Transformación de mayúsculas/minúsculas aplicada al texto justo antes de
 * dibujarlo — no cambia el dato guardado (nombre_impreso, el texto literal
 * de una caja, etc.), solo cómo se ve impreso en ESTA caja. */
export type Mayusculas = "normal" | "todo_mayusculas" | "todo_minusculas" | "capitalizado";

function aplicarMayusculas(texto: string, modo: Mayusculas | undefined): string {
  if (modo === "todo_mayusculas") return texto.toLocaleUpperCase("es");
  if (modo === "todo_minusculas") return texto.toLocaleLowerCase("es");
  if (modo === "capitalizado") {
    return texto
      .toLocaleLowerCase("es")
      .replace(/\p{L}+/gu, (palabra) => palabra.charAt(0).toLocaleUpperCase("es") + palabra.slice(1));
  }
  return texto;
}

/** Rectángulo en puntos PDF (origen: esquina inferior izquierda de la
 * página). `alineacion` es horizontal — el texto siempre se centra
 * verticalmente dentro de la caja; por compatibilidad con cajas guardadas
 * antes de que existieran estos campos, ausentes = "centro" / autoajuste. */
export type CajaPdf = {
  x: number;
  y: number;
  ancho: number;
  alto: number;
  alineacion?: Alineacion;
  /** Tamaño de fuente en puntos — si no se da, se autoajusta a la altura de
   * la caja. Aun dado, se reduce igual si el texto no cabe a lo ancho. */
  tamanoFuente?: number;
  /** "normal" (ausente = normal) | "todo_mayusculas" | "capitalizado". */
  mayusculas?: Mayusculas;
  /** Negrita/cursiva "sintéticas" (se dibujan con la misma fuente incrustada
   * — grosor extra para negrita, inclinación para cursiva — no requieren
   * tener el archivo de la variante Bold/Italic de la fuente). */
  negrita?: boolean;
  cursiva?: boolean;
  subrayado?: boolean;
};

/** Caja de texto libre — mismo shape que CajaPdf, pero con contenido literal
 * fijo (no ligado a datos del participante/curso), definido por el admin en
 * el picker (ej. "Firma del director", un lema institucional). */
export type CajaTexto = CajaPdf & { id: string; texto: string };

const ARCHIVO_POR_FUENTE: Partial<Record<FuenteId, string>> = {
  eb_garamond: "eb-garamond.ttf",
  montserrat: "montserrat.ttf",
  // El .ttf de "Jost" que sirve Google Fonts no es compatible con fontkit
  // (ver comentarios más abajo) — este viene de 1001fonts.net y sí funciona,
  // por eso se empaqueta en vez de descargarse en tiempo real.
  jost: "jost.ttf",
};

const fuenteBytesCache = new Map<string, Buffer>();
function cargarFuenteBytes(archivo: string): Buffer {
  let bytes = fuenteBytesCache.get(archivo);
  if (!bytes) {
    bytes = fs.readFileSync(path.join(process.cwd(), "public/fonts", archivo));
    fuenteBytesCache.set(archivo, bytes);
  }
  return bytes;
}

// User-agent viejo: la API CSS2 de Google Fonts responde con .ttf directo
// (en vez de .woff2) a navegadores que no anuncian soporte woff2 — mismo
// truco ya usado para empaquetar Roboto Mono/EB Garamond/Montserrat en
// public/fonts, aplicado aquí en tiempo real porque la fuente no se conoce
// de antemano (la escribe el admin). Cache por familia: una plantilla con
// 300 participantes hace una sola descarga real, no 300.
const UA_VIEJO =
  "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/534.34 (KHTML, like Gecko) PhantomJS/1.9.7 Safari/534.34";
const fuenteGoogleBytesCache = new Map<string, Buffer>();

async function cargarFuenteGoogleBytes(familia: string): Promise<Buffer> {
  const clave = familia.trim().toLowerCase();
  const cacheada = fuenteGoogleBytesCache.get(clave);
  if (cacheada) return cacheada;

  const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(familia.trim())}&display=swap`;
  const cssResp = await fetch(cssUrl, { headers: { "User-Agent": UA_VIEJO } });
  if (!cssResp.ok) {
    throw new Error(`No se encontró la familia "${familia}" en Google Fonts.`);
  }
  const css = await cssResp.text();
  const match = css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/);
  if (!match) {
    throw new Error(`Google Fonts no devolvió un archivo .ttf para "${familia}".`);
  }

  const ttfResp = await fetch(match[1]);
  if (!ttfResp.ok) {
    throw new Error(`No se pudo descargar el archivo de la fuente "${familia}".`);
  }
  const bytes = Buffer.from(await ttfResp.arrayBuffer());
  fuenteGoogleBytesCache.set(clave, bytes);
  return bytes;
}

// Alternativa a buscar por nombre: una URL. Dos formas válidas:
//  1) Un .ttf directo (de cualquier sitio).
//  2) El link de "embed" que Google Fonts te da en fonts.google.com (un
//     https://fonts.googleapis.com/css2?family=... — es una hoja de
//     estilos, no el archivo en sí) — se detecta y se extrae el .ttf de
//     adentro automáticamente, con el mismo truco de user-agent viejo que
//     usa cargarFuenteGoogleBytes.
// OJO: para algunas fuentes variables (confirmado con "Jost") el .ttf que
// sirve Google Fonts no es compatible con la librería de incrustado, sin
// importar cómo se pida — ni por nombre, ni por este link — en esos casos
// la única salida real es una URL de un .ttf de otra fuente/sitio.
const fuenteUrlBytesCache = new Map<string, Buffer>();
async function cargarFuenteDesdeUrl(urlSinLimpiar: string): Promise<Buffer> {
  // Si el admin pegó el <link> HTML completo de Google Fonts en vez de solo
  // el href (común al copiar desde "Get embed code"), corta cualquier cosa
  // después de una comilla o espacio — deja solo la URL de verdad.
  const urlOriginal = urlSinLimpiar.trim().split(/["'\s]/)[0];

  const cacheada = fuenteUrlBytesCache.get(urlOriginal);
  if (cacheada) return cacheada;

  let urlArchivo = urlOriginal;

  // ¿Es un link de hoja de estilos de Google Fonts en vez de un .ttf
  // directo? Se le pide con el user-agent viejo (igual que
  // cargarFuenteGoogleBytes) y se extrae la URL del .ttf de adentro.
  if (/^https:\/\/fonts\.googleapis\.com\/css/i.test(urlOriginal)) {
    const cssResp = await fetch(urlOriginal, { headers: { "User-Agent": UA_VIEJO } });
    if (!cssResp.ok) {
      throw new Error(`No se pudo leer la hoja de estilos de Google Fonts: ${urlOriginal}`);
    }
    const css = await cssResp.text();
    const match = css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/);
    if (!match) {
      throw new Error(
        `Esa URL de Google Fonts no devolvió un archivo .ttf (puede traer varias familias — revisa que el link solo tenga la fuente que quieres).`
      );
    }
    urlArchivo = match[1];
  }

  const resp = await fetch(urlArchivo);
  if (!resp.ok) {
    throw new Error(`No se pudo descargar la fuente desde ${urlArchivo}.`);
  }
  const bytes = Buffer.from(await resp.arrayBuffer());
  fuenteUrlBytesCache.set(urlOriginal, bytes);
  return bytes;
}

async function embedFuente(
  pdfDoc: PDFDocument,
  fuenteId: FuenteId | null | undefined,
  fuenteCustomNombre?: string | null,
  fuenteCustomUrl?: string | null
): Promise<PDFFont> {
  if (fuenteId === "helvetica") return pdfDoc.embedFont(StandardFonts.Helvetica);
  if (fuenteId === "times_roman") return pdfDoc.embedFont(StandardFonts.TimesRoman);

  pdfDoc.registerFontkit(fontkit);
  // subset:true tiene un bug real en pdf-lib — pierde glifos al recortar la
  // fuente (letras normales como n/s/l/i/u/b desaparecían del diploma,
  // aunque el texto extraído/copiado seguía viéndose correcto). Se
  // incrusta la fuente completa; el costo en tamaño (~100-400KB) es
  // irrelevante para un PDF de una sola página.
  if (fuenteId === "custom") {
    const origen = fuenteCustomUrl?.trim()
      ? { bytes: await cargarFuenteDesdeUrl(fuenteCustomUrl.trim()), etiqueta: fuenteCustomUrl }
      : fuenteCustomNombre
        ? { bytes: await cargarFuenteGoogleBytes(fuenteCustomNombre), etiqueta: fuenteCustomNombre }
        : null;

    if (origen) {
      try {
        return await pdfDoc.embedFont(origen.bytes, { subset: false });
      } catch (err) {
        console.error("[embedFuente custom]", origen.etiqueta, err);
        throw new Error(
          `No se pudo incrustar la fuente "${origen.etiqueta}" — el archivo .ttf no es compatible. Prueba con otra URL de fuente (ej. otro peso/variante) o elige una de las tipografías empaquetadas.`
        );
      }
    }
  }

  const archivo = ARCHIVO_POR_FUENTE[fuenteId ?? "eb_garamond"] ?? ARCHIVO_POR_FUENTE.eb_garamond!;
  return pdfDoc.embedFont(cargarFuenteBytes(archivo), { subset: false });
}

/**
 * Prueba en vivo (para el check verde/rojo del picker) de que una URL de
 * fuente sirve un .ttf descargable Y que la librería puede incrustarlo Y
 * dibujar con él — el mismo fontkit a veces solo truena al DIBUJAR (ver
 * "Jost" en los comentarios de arriba), no al incrustar, así que no basta
 * con probar `embedFont`.
 */
export async function validarFuenteUrl(
  url: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const bytes = await cargarFuenteDesdeUrl(url);
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);
    const font = await pdfDoc.embedFont(bytes, { subset: false });
    font.widthOfTextAtSize("Prueba de fuente Áéíóú", 24);
    return { ok: true };
  } catch (err) {
    console.error("[validarFuenteUrl]", url, err);
    return {
      ok: false,
      error:
        err instanceof Error && err.message.length < 200
          ? err.message
          : "El archivo .ttf no es compatible con el generador de PDFs.",
    };
  }
}

/**
 * Dibuja `texto` dentro de `caja`, reduciendo el tamaño de fuente si no
 * cabe a lo ancho. Verticalmente siempre centrado (`heightAtSize`/offset
 * por mitad — aproximación estándar, asume ascendente≈descendente);
 * horizontalmente según `caja.alineacion` (por defecto "centro").
 */
function dibujarTexto(page: PDFPage, font: PDFFont, textoOriginal: string, caja: CajaPdf, color: Color) {
  if (!textoOriginal.trim()) return;
  const texto = aplicarMayusculas(textoOriginal, caja.mayusculas);
  const tamanoMax = caja.tamanoFuente ?? Math.min(caja.alto * 0.7, 36);
  const padding = caja.ancho * 0.05;
  const anchoDisponible = caja.ancho - padding * 2;
  let size = tamanoMax;
  let anchoTexto = font.widthOfTextAtSize(texto, size);
  while (anchoTexto > anchoDisponible && size > 6) {
    size -= 1;
    anchoTexto = font.widthOfTextAtSize(texto, size);
  }

  const altoTexto = font.heightAtSize(size);
  const cy = caja.y + caja.alto / 2;
  const y = cy - altoTexto / 2;

  // "Justificado" solo tiene sentido con 2+ palabras (estirar una sola
  // palabra se vería mal) — si no aplica, se dibuja como un solo bloque
  // igual que las otras alineaciones.
  const palabras = texto.split(/\s+/).filter(Boolean);
  const puedeJustificar = caja.alineacion === "justificado" && palabras.length > 1 && anchoTexto < anchoDisponible;

  // Cada "segmento" es un trozo de texto + la x donde empieza — para
  // justificado son las palabras una por una con espacio extra calculado
  // entre ellas; para todo lo demás, es el texto completo en un solo bloque.
  let segmentos: { texto: string; x: number }[];
  let xInicio: number;
  let xFin: number;

  if (puedeJustificar) {
    const espacioExtra = (anchoDisponible - anchoTexto) / (palabras.length - 1);
    let cursor = caja.x + padding;
    segmentos = palabras.map((palabra) => {
      const seg = { texto: palabra, x: cursor };
      const anchoPalabra = font.widthOfTextAtSize(palabra, size);
      const anchoEspacio = font.widthOfTextAtSize(" ", size);
      cursor += anchoPalabra + anchoEspacio + espacioExtra;
      return seg;
    });
    xInicio = caja.x + padding;
    xFin = caja.x + padding + anchoDisponible;
  } else {
    let x: number;
    if (caja.alineacion === "izquierda" || caja.alineacion === "justificado") {
      x = caja.x + padding;
    } else if (caja.alineacion === "derecha") {
      x = caja.x + caja.ancho - padding - anchoTexto;
    } else {
      x = caja.x + caja.ancho / 2 - anchoTexto / 2;
    }
    segmentos = [{ texto, x }];
    xInicio = x;
    xFin = x + anchoTexto;
  }

  // Negrita "sintética": redibuja cada segmento un par de veces con un
  // desplazamiento de menos de 1pt — engrosa el trazo sin necesitar el
  // archivo de la variante Bold de la fuente (que casi nunca está
  // disponible para fuentes custom/por URL).
  const desplazamientos = caja.negrita
    ? [
        [0, 0],
        [size * 0.018, 0],
        [0, size * 0.018],
        [size * 0.018, size * 0.018],
      ]
    : [[0, 0]];

  for (const seg of segmentos) {
    for (const [dx, dy] of desplazamientos) {
      page.drawText(seg.texto, {
        x: seg.x + dx,
        y: y + dy,
        size,
        font,
        color,
        // Cursiva "sintética": inclina el texto ~12° en vez de necesitar la
        // variante Italic de la fuente — mismo criterio que la negrita.
        xSkew: caja.cursiva ? degrees(12) : degrees(0),
      });
    }
  }

  if (caja.subrayado) {
    const grosor = Math.max(0.75, size * 0.05);
    page.drawLine({
      start: { x: xInicio, y: y - size * 0.12 },
      end: { x: xFin, y: y - size * 0.12 },
      thickness: grosor,
      color,
    });
  }
}

/**
 * Genera el PDF final de un diploma: plantilla + nombre del participante /
 * título del curso / fecha / QR — las cuatro son opcionales, solo se
 * dibujan si la plantilla tiene esa caja configurada (el admin puede
 * quitar cualquiera, incluido el nombre). No se persiste en ningún lado —
 * se genera al vuelo cada vez que se pide (mismo criterio que el QR de
 * certificados, que tampoco se guarda como archivo).
 */
export async function generarDiplomaPdf(params: {
  plantillaBytes: Uint8Array;
  fuente?: FuenteId | null;
  fuenteCustomNombre?: string | null;
  fuenteCustomUrl?: string | null;
  cajaNombre?: CajaPdf | null;
  cajaTitulo?: CajaPdf | null;
  cajaFecha?: CajaPdf | null;
  cajaQr?: CajaPdf | null;
  cajasTexto?: CajaTexto[] | null;
  nombre: string;
  tituloCurso?: string | null;
  fecha?: string | null;
  qrPngBuffer?: Buffer | null;
}): Promise<Uint8Array> {
  const {
    plantillaBytes,
    fuente,
    fuenteCustomNombre,
    fuenteCustomUrl,
    cajaNombre,
    cajaTitulo,
    cajaFecha,
    cajaQr,
    cajasTexto,
    nombre,
    tituloCurso,
    fecha,
    qrPngBuffer,
  } = params;

  const pdfDoc = await PDFDocument.load(plantillaBytes);
  const font = await embedFuente(pdfDoc, fuente, fuenteCustomNombre, fuenteCustomUrl);
  const page = pdfDoc.getPages()[0];
  const negro = rgb(0.06, 0.09, 0.16); // #0f172a, mismo tono que el resto del sistema

  // Con fuentes custom (por nombre o por URL), fontkit a veces solo truena
  // al DIBUJAR (no al incrustar) — el error real pasa adentro de
  // widthOfTextAtSize/drawText, no en embedFont. Por eso todo el bloque de
  // dibujo queda envuelto aquí, no solo el incrustado en embedFuente().
  try {
    // NFC: algunos navegadores/teclados (ej. composición de acentos en Mac)
    // guardan "o" + tilde combinante por separado (NFD) en vez de "ó" ya
    // compuesta. Las fuentes estándar de pdf-lib (Helvetica/Times, WinAnsi)
    // no saben codificar el acento combinante suelto y truena "WinAnsi
    // cannot encode...". Normalizar a NFC lo compone antes de dibujar.
    if (cajaNombre) {
      dibujarTexto(page, font, nombre.normalize("NFC"), cajaNombre, negro);
    }

    if (cajaTitulo && tituloCurso) {
      dibujarTexto(page, font, tituloCurso.normalize("NFC"), cajaTitulo, negro);
    }

    if (cajaFecha && fecha) {
      dibujarTexto(page, font, fecha.normalize("NFC"), cajaFecha, negro);
    }
  } catch (err) {
    console.error("[generarDiplomaPdf] dibujarTexto", err);
    if (fuente === "custom") {
      throw new Error(
        `No se pudo usar esta tipografía personalizada — el archivo .ttf no es compatible con el generador de PDFs (pasa con algunas fuentes variables, ej. "Jost"). Prueba con otra URL de fuente o elige una de las tipografías empaquetadas.`
      );
    }
    throw err;
  }

  if (cajaQr && qrPngBuffer) {
    const qrImage = await pdfDoc.embedPng(qrPngBuffer);
    page.drawImage(qrImage, {
      x: cajaQr.x,
      y: cajaQr.y,
      width: cajaQr.ancho,
      height: cajaQr.alto,
    });
  }

  // Cajas de texto libre — contenido literal fijo por plantilla, igual en
  // todos los diplomas que salgan de ella (no viene del participante/curso).
  for (const caja of cajasTexto ?? []) {
    dibujarTexto(page, font, caja.texto.normalize("NFC"), caja, negro);
  }

  return pdfDoc.save();
}

/** Lee ancho/alto (en puntos) de la primera página de un PDF — se usa una
 * sola vez al subir una plantilla nueva, para que el picker sepa la escala.
 * También sirve para plantillas horizontales: no asume portrait, solo lee
 * las dimensiones reales de la página. */
export async function medirPaginaPdf(
  pdfBytes: Uint8Array
): Promise<{ ancho: number; alto: number }> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const page = pdfDoc.getPages()[0];
  return { ancho: page.getWidth(), alto: page.getHeight() };
}
