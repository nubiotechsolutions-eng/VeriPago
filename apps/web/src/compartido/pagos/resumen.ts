import { inicioDeHoy } from "../fechas/fechas";

type PagoHora = { montoCentimos: number; recibidoEn: string };
export type TotalHora = { hora: number; centimos: number };

/** Total por hora de Lima, sin saltos entre la primera y la última hora con pagos. */
export function totalPorHora(pagos: readonly PagoHora[]): TotalHora[] {
  if (pagos.length === 0) return [];
  const totales = new Map<number, number>();
  for (const p of pagos) {
    const fecha = new Date(p.recibidoEn);
    const hora = Math.floor((fecha.getTime() - inicioDeHoy(fecha).getTime()) / 3_600_000);
    totales.set(hora, (totales.get(hora) ?? 0) + p.montoCentimos);
  }
  const horas = [...totales.keys()];
  const primera = Math.min(...horas);
  return Array.from({ length: Math.max(...horas) - primera + 1 }, (_, i) => ({
    hora: primera + i, centimos: totales.get(primera + i) ?? 0,
  }));
}

const simplificar = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** Busca por pagador o código, sin distinguir tildes ni mayúsculas. */
export function filtrarPagos<T extends { pagador: string; codigo: string | null }>(pagos: readonly T[], busqueda: string): T[] {
  const texto = simplificar(busqueda);
  return pagos.filter((p) => simplificar(p.pagador).includes(texto) || (p.codigo ?? "").includes(texto));
}

export type FiltroEstado = "todos" | "sin_atender" | "atendidos";

export const filtrarPorEstado = <T extends { atendido: boolean }>(pagos: readonly T[], estado: FiltroEstado): T[] =>
  pagos.filter((p) => estado === "todos" || p.atendido === (estado === "atendidos"));

const RECIENTE = 60_000;

/** Recién llegado: se resalta hasta la siguiente actualización. */
export const esReciente = (recibidoEn: string, ahora: string) => Date.parse(ahora) - Date.parse(recibidoEn) < RECIENTE;
