export type EstadoAvisos = "activo" | "por_activar" | "bloqueado" | "falta_instalar" | "no_disponible";

/** Las notificaciones de este celular o computadora. */
export type EquipoAvisos = {
  estado(): EstadoAvisos;
  /** Pide el permiso. Debe llamarse desde un toque. */
  pedir(): Promise<EstadoAvisos>;
  /** Con el permiso dado, anota este equipo para la sesión actual. */
  registrar(): Promise<void>;
};
