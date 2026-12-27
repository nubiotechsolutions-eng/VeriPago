export type PagoPanel = { id: string; pagador: string; montoCentimos: number; codigo: string | null; recibidoEn: string; atendido: boolean; atendidoPor: string | null };
/** Código de caja sin usar. `acceso` es nulo si se creó de una forma que no se puede volver a mostrar. */
export type CodigoPendiente = { id: string; nombre: string; acceso: { codigo: string; enlace: string; qr: string } | null };
export type SucursalPanel = {
  id: string;
  negocioId: string;
  nombre: string;
  lector: { id: string; ultimaSenalEn: string | null } | null;
  cajas: { id: string; nombre: string }[];
  codigos: CodigoPendiente[];
  pagos: PagoPanel[];
};
export type CajaPanel = { id: string; nombre: string; sucursal: string; sucursalId: string; pagos: PagoPanel[] };
export type NegocioPanel = { id: string; nombre: string; sucursales: SucursalPanel[] };

export function nombreLibre(cajas: readonly { nombre: string }[]): string {
  const usados = new Set(cajas.map((c) => c.nombre.trim().toLowerCase()));
  let n = 1;
  while (usados.has(`caja ${n}`)) n++;
  return `Caja ${n}`;
}

export const totalCentimos = (pagos: readonly PagoPanel[]) => pagos.reduce((suma, p) => suma + p.montoCentimos, 0);

export const COOKIE_LOCAL = "veripago_local";

/** Un local a la vez. Si el recordado ya no existe o no es propio, el primero. */
export function elegirLocal(negocios: readonly NegocioPanel[], recordado: string | undefined) {
  const locales = negocios.flatMap((negocio) => negocio.sucursales.map((sucursal) => ({ negocio, sucursal })));
  return { locales, actual: locales.find((l) => l.sucursal.id === recordado) ?? locales[0] };
}
