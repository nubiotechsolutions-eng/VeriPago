export type Validacion =
  | { estado: "confirmado"; pagador: string; montoCentimos: number; recibidoEn: string }
  | { estado: "usado"; atendidoEn: string; atendidoPor: string }
  | { estado: "antiguo"; recibidoEn: string }
  | { estado: "bloqueado"; minutos: number }
  | { estado: "no_llega" | "sin_senal" | "ilegible" };

/** Lo que puede cambiar en unos segundos se vuelve a preguntar solo. */
export const puedeCambiar = (v: Validacion) => v.estado === "no_llega" || v.estado === "sin_senal" || v.estado === "ilegible";
