export type Senal = {
  versionApp?: string | undefined;
  bateria?: number | undefined;
  permisoNotificaciones?: boolean | undefined;
};

export interface RepositorioDispositivos {
  /** Devuelve el id del dispositivo vigente con ese hash, o null. */
  buscarVigente(hashCredencial: string): Promise<string | null>;
  /** Devuelve false si el dispositivo fue revocado. */
  registrarSenal(dispositivoId: string, senal: Senal): Promise<boolean>;
}

export interface LimitadorSolicitudes {
  permitir(clave: string, limite: number, ventanaSegundos: number): Promise<boolean>;
}

/** Tras 5 fallos en 15 minutos, bloquea 15 minutos. Devuelve los segundos que faltan, o 0. */
export interface Bloqueos {
  segundos(clave: string): Promise<number>;
  anotarFallo(clave: string, tipo: "ingreso" | "codigo", correo?: string): Promise<number>;
}
