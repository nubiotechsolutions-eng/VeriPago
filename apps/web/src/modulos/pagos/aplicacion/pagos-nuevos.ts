export type PagoReciente = { id: string; pagador: string; montoCentimos: number; codigo: string | null; recibidoEn: string; sucursal: string };

const RECIENTE = 2 * 60_000;

/** Los que no estaban en la lectura anterior. Uno viejo que recién aparece, como al reactivar un negocio, no se anuncia. */
export function pagosNuevos(antes: readonly PagoReciente[], despues: readonly PagoReciente[], ahora: string): PagoReciente[] {
  const vistos = new Set(antes.map((p) => p.id));
  const desde = Date.parse(ahora) - RECIENTE;
  return despues.filter((p) => !vistos.has(p.id) && Date.parse(p.recibidoEn) >= desde);
}
