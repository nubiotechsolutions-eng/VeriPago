import { formatearSoles } from "../../../compartido/dinero/dinero";

export type Mensaje = { titulo: string; texto: string; ruta: string };
export type PagoAvisado = { pagador: string; montoCentimos: number };

/** Al vendedor nunca se le dice cuál: para saberlo debe validarlo. */
export function mensajePago(pago: PagoAvisado, { esVendedor, sucursal }: { esVendedor: boolean; sucursal: string | null }): Mensaje {
  if (esVendedor) return { titulo: "Pago recibido", texto: "Valídalo con la foto o el código de tu cliente.", ruta: "/caja" };
  return {
    titulo: `Nuevo Yape: ${formatearSoles(pago.montoCentimos)}`,
    texto: `De ${pago.pagador}${sucursal ? ` · ${sucursal}` : ""}`,
    ruta: "/panel/pagos",
  };
}
