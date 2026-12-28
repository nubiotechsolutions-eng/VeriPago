import { mostrarDia, mostrarHora } from "../../../compartido/fechas/fechas";
import { leerRango, type Rango } from "../../../compartido/fechas/rango";

export type PagoHistorial = {
  id: string; sucursal: string; pagador: string; montoCentimos: number; codigo: string | null;
  recibidoEn: string; atendido: boolean; atendidoPor: string | null; conFoto?: boolean;
};
export type Historial = {
  cantidad: number; totalCentimos: number; sinAtender: number;
  porDia: { dia: string; cantidad: number; totalCentimos: number }[];
  pagos: PagoHistorial[];
};
export type FiltrosPagos = Rango & { sucursal: string; estado: "" | "recibido" | "atendido"; buscar: string; pagina: number };

export const POR_PAGINA = 50;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function leerFiltros(p: Record<string, unknown>, hoy: string): FiltrosPagos {
  const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const pagina = Number(texto(p.pagina));
  return {
    ...leerRango(p.desde, p.hasta, hoy),
    sucursal: UUID.test(texto(p.sucursal)) ? texto(p.sucursal) : "",
    estado: p.estado === "recibido" || p.estado === "atendido" ? p.estado : "",
    buscar: texto(p.buscar).slice(0, 80),
    pagina: Number.isInteger(pagina) && pagina > 0 && pagina < 100_000 ? pagina : 1,
  };
}

/** Para la dirección: sin los filtros vacíos. */
export function escribirFiltros({ pagina, ...f }: FiltrosPagos, nuevaPagina = pagina): string {
  const datos = Object.entries({ ...f, pagina: nuevaPagina > 1 ? String(nuevaPagina) : "" }).filter(([, v]) => v !== "");
  return new URLSearchParams(datos).toString();
}

function celda(valor: string): string {
  // Un texto que empieza así se ejecutaría como fórmula al abrirlo en Excel.
  const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return `"${seguro.replaceAll('"', '""')}"`;
}

export function aCsv(pagos: readonly PagoHistorial[]): string {
  const filas = pagos.map((p) => [
    celda(mostrarDia(p.recibidoEn)), celda(mostrarHora(p.recibidoEn)), celda(p.sucursal), celda(p.pagador),
    // La fórmula conserva los ceros del código. Solo tiene números, lo garantiza la base.
    p.codigo ? `"=""${p.codigo}"""` : "", (p.montoCentimos / 100).toFixed(2),
    p.atendido ? "Atendido" : "Sin atender", celda(p.atendidoPor ?? ""),
  ].join(","));
  // La marca inicial hace que Excel lea bien las tildes.
  return `\uFEFF${["Fecha,Hora,Sucursal,Pagador,Código,Monto (S/),Estado,Atendido por", ...filas].join("\r\n")}\r\n`;
}
