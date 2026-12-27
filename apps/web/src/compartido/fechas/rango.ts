import { diaDeLima, inicioDeDia, sumarDias } from "./fechas";

/** Días de Lima, ambos incluidos. */
export type Rango = { desde: string; hasta: string };
const MAXIMO_DIAS = 366;

const esDia = (texto: unknown): texto is string => {
  if (typeof texto !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = inicioDeDia(texto);
  // Rechaza fechas como 2026-02-31, que JavaScript convertiría en marzo.
  return !Number.isNaN(fecha.getTime()) && diaDeLima(fecha) === texto;
};

/** Lo que llega de la dirección puede ser cualquier cosa: siempre devuelve un rango válido. */
export function leerRango(desde: unknown, hasta: unknown, hoy: string): Rango {
  let a = esDia(desde) ? desde : esDia(hasta) ? hasta : sumarDias(hoy, -6);
  let b = esDia(hasta) ? hasta : esDia(desde) ? desde : hoy;
  if (a > b) [a, b] = [b, a];
  const minimo = sumarDias(b, 1 - MAXIMO_DIAS);
  return { desde: a < minimo ? minimo : a, hasta: b };
}

/** Desde el primer instante hasta el inicio del día siguiente, sin incluirlo. */
export const limites = ({ desde, hasta }: Rango) => ({
  desde: inicioDeDia(desde).toISOString(), hasta: inicioDeDia(sumarDias(hasta, 1)).toISOString(),
});

export function atajos(hoy: string): (Rango & { texto: string })[] {
  const ayer = sumarDias(hoy, -1);
  return [
    { texto: "Hoy", desde: hoy, hasta: hoy },
    { texto: "Ayer", desde: ayer, hasta: ayer },
    { texto: "Últimos 7 días", desde: sumarDias(hoy, -6), hasta: hoy },
    { texto: "Este mes", desde: `${hoy.slice(0, 8)}01`, hasta: hoy },
  ];
}
