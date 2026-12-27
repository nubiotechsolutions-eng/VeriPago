export type SesionCaja = { accessToken: string; refreshToken: string };

export interface RepositorioVinculacion {
  crearCodigo(datos: { id: string; hash: string; negocioId: string; sucursalId: string; nombre: string }): Promise<void>;
  existeVigente(hash: string): Promise<boolean>;
  /** Gasta el código. Devuelve false si otra pantalla lo usó antes. */
  canjear(hash: string, usuarioId: string): Promise<boolean>;
}

export interface SesionesCaja {
  crear(): Promise<SesionCaja & { usuarioId: string }>;
  eliminar(usuarioId: string): Promise<void>;
}
