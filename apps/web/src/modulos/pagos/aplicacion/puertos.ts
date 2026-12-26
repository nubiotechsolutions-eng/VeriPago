export type DatosEvento = {
  dispositivoId: string;
  eventoId: string;
  origen: string;
  notificadoEn: string | null;
  /** Para lectores que no conservan el eventoId al reintentar. */
  ventanaDuplicadosSegundos: number | null;
};

export type ResultadoGuardado = "guardado" | "duplicado" | "revocado";

export interface RepositorioAvisos {
  guardarPago(
    evento: DatosEvento,
    pago: { pagador: string; montoCentimos: number; codigo: string | null },
  ): Promise<ResultadoGuardado>;
  guardarNoReconocido(
    evento: DatosEvento,
    aviso: { titulo: string; texto: string },
  ): Promise<ResultadoGuardado>;
}
