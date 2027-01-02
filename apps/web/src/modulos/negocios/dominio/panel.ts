export type PagoPanel = { id: string; pagador: string; montoCentimos: number; codigo: string | null; recibidoEn: string; atendido: boolean; atendidoPor: string | null; conFoto?: boolean };
/** `acceso` es nulo si se creó de una forma que no se puede volver a mostrar. */
export type VendedorPanel = { id: string; nombre: string; acceso: { codigo: string; enlace: string; qr: string } | null };
export type SucursalPanel = {
  id: string;
  negocioId: string;
  nombre: string;
  /** A nombre de quién llegan sus Yapes. */
  nombreYape: string | null;
  lector: { id: string; ultimaSenalEn: string | null } | null;
  cajas: { id: string; nombre: string }[];
  /** De hoy. Vacío si la sección no los muestra. */
  pagos: PagoPanel[];
};
/** Para Inicio. */
export type SucursalInicio = SucursalPanel & { sinVendedores: boolean };
/** Para Vendedores. */
export type SucursalVendedores = Omit<SucursalPanel, "cajas"> & {
  /** Ya vinculados; el identificador es el de su caja. */
  cajas: VendedorPanel[];
  /** Falta vincular; el identificador es el del código. */
  codigos: VendedorPanel[];
};
export type CajaPanel = { id: string; nombre: string; sucursal: string; sucursalId: string; pagos: PagoPanel[] };
export type NegocioPanel<S = SucursalPanel> = { id: string; nombre: string; sucursales: S[] };

export const totalCentimos = (pagos: readonly PagoPanel[]) => pagos.reduce((suma, p) => suma + p.montoCentimos, 0);

export const COOKIE_LOCAL = "veripago_local";

/** Un local a la vez. Si el recordado ya no existe o no es propio, el primero. */
export function elegirLocal<S extends SucursalPanel>(negocios: readonly NegocioPanel<S>[], recordado: string | undefined) {
  const locales = negocios.flatMap((negocio) => negocio.sucursales.map((sucursal) => ({ negocio, sucursal })));
  return { locales, actual: locales.find((l) => l.sucursal.id === recordado) ?? locales[0] };
}
