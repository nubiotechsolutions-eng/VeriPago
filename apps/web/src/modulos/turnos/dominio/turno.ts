import { formatearSoles } from "../../../compartido/dinero/dinero";

export type TipoMovimiento = "venta" | "ingreso" | "gasto" | "retiro";
export type Movimiento = { id: string; tipo: TipoMovimiento; montoCentimos: number; motivo: string | null; creadoEn: string; anulado: boolean };
export type Vendedor = { id: string; nombre: string };

export type TurnoAbierto = {
  id: string; vendedor: string; abiertoEn: string; fondoCentimos: number;
  ventasCentimos: number; digitalesCentimos: number; digitales: number; movimientos: Movimiento[];
};
/** Sin conteo cuando lo cerró el dueño desde el panel. */
export type Cierre = {
  vendedor: string; cerradoEn: string; fondoCentimos: number; ventasCentimos: number; digitalesCentimos: number;
  esperadoCentimos: number; contadoCentimos: number | null; diferenciaCentimos: number | null; observacion: string | null;
};
export type EstadoTurno = { vendedores: Vendedor[]; turno: TurnoAbierto | null; ultimo: Cierre | null };
export type Conteo = { cerrado: boolean; esperadoCentimos: number; contadoCentimos: number; diferenciaCentimos: number };

export type TurnoPanel = {
  id: string; sucursal: string; caja: string; vendedor: string; abiertoEn: string; fondoCentimos: number;
  primerConteoCentimos: number | null; cierre: Cierre | null; movimientos: Movimiento[];
};

export const TIPOS: Record<TipoMovimiento, string> = { venta: "Venta en efectivo", ingreso: "Ingreso", gasto: "Gasto", retiro: "Retiro" };
/** Lo que entra suma al efectivo; lo que sale, resta. */
export const suma = (tipo: TipoMovimiento) => tipo === "venta" || tipo === "ingreso";

export function textoDiferencia(centimos: number | null): string {
  if (centimos === null) return "Sin conteo";
  if (centimos === 0) return "Cuadra";
  return centimos < 0 ? `Faltan ${formatearSoles(-centimos)}` : `Sobran ${formatearSoles(centimos)}`;
}

/** Efectivo y pagos digitales atendidos. Los ingresos no son ventas. */
export const totalVendido = (c: { ventasCentimos: number; digitalesCentimos: number }) => c.ventasCentimos + c.digitalesCentimos;

/** El vendedor corrigió su conteo después de ver lo esperado. */
export const corrigioConteo = (t: TurnoPanel) =>
  t.primerConteoCentimos !== null && t.cierre?.contadoCentimos != null && t.primerConteoCentimos !== t.cierre.contadoCentimos;
