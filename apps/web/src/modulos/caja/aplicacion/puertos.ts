import type { DatosCaja } from "../dominio/caja";
import type { DatosComprobante } from "../dominio/comprobante";
import type { Validacion } from "../dominio/validacion";

export type ResultadoVinculacion = "vinculada" | "codigo_invalido" | { bloqueadoMinutos: number };
export type PagoBuscado = { montoCentimos: number; codigo: string };

export interface FuenteCaja {
  /** Nulo cuando la caja no está vinculada o fue revocada. Falla si no hay conexión. */
  leer(): Promise<DatosCaja | "desactivada" | null>;
  /** Repetir con el mismo intento no gasta otro pago. */
  validar(intento: string, pago: PagoBuscado): Promise<Validacion>;
  /** Avisa que hay algo nuevo. Devuelve cómo dejar de escuchar. */
  escuchar(sucursalId: string, alNovedad: () => void, alCambiar: (enVivo: boolean) => void): () => void;
  vincular(codigo: string): Promise<ResultadoVinculacion>;
  desvincular(): Promise<void>;
}

/** Lee la foto en el propio equipo: la imagen no se envía ni se guarda. */
export interface LectorFoto {
  preparar(): void;
  leer(archivo: Blob): Promise<DatosComprobante>;
}
