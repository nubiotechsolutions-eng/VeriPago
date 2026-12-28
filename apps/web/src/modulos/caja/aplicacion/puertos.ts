import type { DatosCaja } from "../dominio/caja";
import type { DatosFoto } from "../dominio/comprobante";
import type { Validacion } from "../dominio/validacion";

export type ResultadoVinculacion = "vinculada" | "codigo_invalido" | { bloqueadoMinutos: number };
export type PagoBuscado = { montoCentimos: number; codigo: string };

export interface FuenteCaja {
  /** Nulo cuando la caja no está vinculada o fue revocada. Falla si no hay conexión. */
  leer(): Promise<DatosCaja | "desactivada" | null>;
  /** Repetir con el mismo intento no gasta otro pago. */
  validar(intento: string, pago: PagoBuscado): Promise<Validacion>;
  /** Para el administrador, cuando ese intento ya confirmó un pago. */
  guardarFoto(intento: string, foto: Blob): Promise<void>;
  /** Avisa que hay algo nuevo. Devuelve cómo dejar de escuchar. */
  escuchar(sucursalId: string, alNovedad: () => void, alCambiar: (enVivo: boolean) => void): () => void;
  vincular(codigo: string): Promise<ResultadoVinculacion>;
  desvincular(): Promise<void>;
}

/** Lee la foto en el propio equipo. */
export interface LectorFoto {
  preparar(): void;
  leer(archivo: Blob): Promise<DatosFoto>;
  /** Copia liviana para guardar. */
  achicar(archivo: Blob): Promise<Blob>;
}
