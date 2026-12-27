import { leerSoles } from "../../../compartido/dinero/dinero";

export type DatosComprobante = { montoCentimos: number | null; codigo: string | null };

const CON_SIGNO = /(?:^|[^\p{L}\d])S\s?\/\s?\.?\s?(\d[\d.,]*)/giu;
// A veces "S/" se lee "s", "sl" o "s|". Con "s125" no se sabe si el 1 es la barra: no se adivina.
const SIGNO_DANADO = /^s(?:[il|]\s*|\.?\s+|(?!1))(\d[\d.,]*)$/i;
// Sin letras en medio: el número del celular, más abajo, no es el código.
const CODIGO = /segurid\p{L}*[^\d\p{L}]{0,30}(\d)[^\d\p{L}]{0,4}(\d)[^\d\p{L}]{0,4}(\d)(?![^\n\d]{0,2}\d)/iu;

/** Lo dudoso queda nulo: el vendedor lo escribe. */
export function leerComprobante(texto: string): DatosComprobante {
  const montos = [...texto.matchAll(CON_SIGNO)].map((p) => p[1]!);
  if (montos.length === 0) {
    for (const linea of texto.split("\n")) {
      const danado = SIGNO_DANADO.exec(linea.trim());
      if (danado) montos.push(danado[1]!);
    }
  }
  const leidos = new Set(montos.map(leerMonto).filter((m) => m !== null));
  const codigo = CODIGO.exec(texto);
  return {
    montoCentimos: leidos.size === 1 ? [...leidos][0]! : null,
    codigo: codigo ? codigo.slice(1).join("") : null,
  };
}

export function leerMonto(texto: string): number | null {
  const centimos = leerSoles(texto.replace(/[.,]+$/, ""));
  return centimos && centimos > 0 ? centimos : null;
}

/** Los tres dígitos de la zona del código; con más o menos, no se usa. */
export const leerCodigoSuelto = (texto: string) => /^\D*(\d)\D*(\d)\D*(\d)\D*$/.exec(texto)?.slice(1).join("") ?? null;
