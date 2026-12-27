import type { DatosCaja } from "../dominio/caja";

export type ResultadoVinculacion = "vinculada" | "codigo_invalido" | { bloqueadoMinutos: number };

export interface FuenteCaja {
  /** Nulo cuando la caja no está vinculada o fue revocada. Falla si no hay conexión. */
  leer(): Promise<DatosCaja | "desactivada" | null>;
  /** Devuelve false si otra caja lo atendió antes. */
  atender(pagoId: string): Promise<boolean>;
  /** Avisa que hay algo nuevo. Devuelve cómo dejar de escuchar. */
  escuchar(sucursalId: string, alNovedad: () => void, alCambiar: (enVivo: boolean) => void): () => void;
  vincular(codigo: string): Promise<ResultadoVinculacion>;
  desvincular(): Promise<void>;
}
