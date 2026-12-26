export type Aviso = { origen: string; titulo: string; texto: string };

export type ResultadoInterpretacion =
  | { tipo: "pago"; pagador: string; montoCentimos: number; codigo: string | null }
  | { tipo: "ignorado" }
  | { tipo: "no_reconocido" };

export interface InterpreteAviso {
  readonly origen: string;
  interpretar(aviso: Aviso): ResultadoInterpretacion;
}
