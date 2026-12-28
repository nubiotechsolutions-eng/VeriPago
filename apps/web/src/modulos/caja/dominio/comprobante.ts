import { leerSoles } from "../../../compartido/dinero/dinero";

export type DatosComprobante = { montoCentimos: number | null; codigo: string | null };
export type DatosFoto = DatosComprobante & { receptor: string | null };

const CON_SIGNO = /(?:^|[^\p{L}\d])S\s?\/\s?\.?\s?(\d[\d.,]*)/giu;
// A veces "S/" se lee "s", "sl" o "s|". Con "s125" no se sabe si el 1 es la barra: no se adivina.
const SIGNO_DANADO = /^s(?:[il|]\s*|\.?\s+|(?!1))(\d[\d.,]*)$/i;
/** Una palabra leída y su lugar en la imagen. */
export type Palabra = { texto: string; x0: number; y0: number; x1: number; y1: number };

/** Lo dudoso queda nulo: el vendedor lo escribe. */
export function leerMontoComprobante(texto: string): number | null {
  const montos = [...texto.matchAll(CON_SIGNO)].map((p) => p[1]!);
  if (montos.length === 0) {
    for (const linea of texto.split("\n")) {
      const danado = SIGNO_DANADO.exec(linea.trim());
      if (danado) montos.push(danado[1]!);
    }
  }
  const leidos = new Set(montos.map(leerMonto).filter((m) => m !== null));
  return leidos.size === 1 ? [...leidos][0]! : null;
}

export const buscarSeguridad = (palabras: Palabra[]) => palabras.find((p) => /segurid/i.test(p.texto));

/**
 * Yape pone un ícono (i) junto a "SEGURIDAD" y las cifras lejos, a la derecha. El ícono se lee como
 * letra o como número: por eso solo vale el último grupo de la fila, y con tres cifras exactas.
 */
export function leerCodigo(palabras: Palabra[]): string | null {
  const ancla = buscarSeguridad(palabras);
  if (!ancla) return null;
  const alto = ancla.y1 - ancla.y0;
  const centro = (p: Palabra) => (p.y0 + p.y1) / 2;
  const fila = palabras
    .filter((p) => p.x0 >= ancla.x1 && Math.abs(centro(p) - centro(ancla)) < alto * 2 && /[\p{L}\d]/u.test(p.texto))
    .sort((a, b) => a.x0 - b.x0);
  let inicio = 0;
  for (let i = 1; i < fila.length; i++) if (fila[i]!.x0 - fila[i - 1]!.x1 > alto * 7) inicio = i;
  const grupo = fila.slice(inicio).map((p) => p.texto).join(" ");
  return /\p{L}/u.test(grupo) ? null : leerCodigoSuelto(grupo);
}

export function leerMonto(texto: string): number | null {
  const centimos = leerSoles(texto.replace(/[.,]+$/, ""));
  return centimos && centimos > 0 ? centimos : null;
}

/** Los tres dígitos de la zona del código; con más o menos, no se usa. */
export const leerCodigoSuelto = (texto: string) => /^\D*(\d)\D*(\d)\D*(\d)\D*$/.exec(texto)?.slice(1).join("") ?? null;
