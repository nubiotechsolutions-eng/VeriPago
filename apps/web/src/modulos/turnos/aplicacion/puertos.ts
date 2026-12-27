import type { Conteo, EstadoTurno, TipoMovimiento } from "../dominio/turno";

export interface FuenteTurno {
  /** Nulo si la caja ya no está vinculada. */
  leer(): Promise<EstadoTurno | null>;
  abrir(vendedorId: string | null, fondoCentimos: number): Promise<void>;
  /** Repetir con el mismo `id` no lo registra dos veces. */
  registrar(movimiento: { id: string; tipo: TipoMovimiento; montoCentimos: number; motivo: string }): Promise<void>;
  anular(movimientoId: string): Promise<void>;
  /** Si no cuadra y falta la observación, devuelve la diferencia sin cerrar. */
  cerrar(turnoId: string, contadoCentimos: number, observacion: string): Promise<Conteo>;
}
