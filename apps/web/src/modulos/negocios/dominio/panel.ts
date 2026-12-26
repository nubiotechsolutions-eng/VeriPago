export type PagoPanel = { id: string; pagador: string; montoCentimos: number; codigo: string | null; recibidoEn: string; atendido: boolean };
export type SucursalPanel = {
  id: string;
  negocioId: string;
  nombre: string;
  ultimaSenalEn: string | null;
  tieneLector: boolean;
  cajas: string[];
  pagos: PagoPanel[];
};
export type NegocioPanel = { id: string; nombre: string; sucursales: SucursalPanel[] };

export const totalCentimos = (pagos: readonly PagoPanel[]) => pagos.reduce((suma, p) => suma + p.montoCentimos, 0);
