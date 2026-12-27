export type SesionCaja = { accessToken: string; refreshToken: string };

export interface RepositorioVinculacion {
  crearCodigo(datos: { id: string; hash: string; negocioId: string; sucursalId: string; nombre: string }): Promise<void>;
  /** `terminalId` es nulo si aún no se usa. Quien llama ya comprobó que las sucursales le pertenecen. */
  leerCodigos(sucursalIds: string[]): Promise<{ id: string; sucursalId: string; nombre: string; hash: string; terminalId: string | null }[]>;
  existeVigente(hash: string): Promise<boolean>;
  /** Vincula el equipo; si el vendedor ya tenía otro, lo reemplaza. Falso si el código ya no sirve. */
  canjear(hash: string, usuarioId: string): Promise<boolean>;
}

export interface SesionesCaja {
  crear(): Promise<SesionCaja & { usuarioId: string }>;
  eliminar(usuarioId: string): Promise<void>;
}
