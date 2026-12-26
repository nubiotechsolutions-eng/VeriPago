import type { Aviso, InterpreteAviso } from "../dominio/aviso";
import type { DatosEvento, RepositorioAvisos, ResultadoGuardado } from "./puertos";

export type SolicitudAviso = DatosEvento & Aviso;
export type EstadoAviso = ResultadoGuardado | "ignorado" | "no_reconocido";
export type RegistrarAviso = (solicitud: SolicitudAviso) => Promise<EstadoAviso>;

export function crearRegistrarAviso(
  interpretes: readonly InterpreteAviso[],
  repositorio: RepositorioAvisos,
): RegistrarAviso {
  return async ({ titulo, texto, ...evento }) => {
    const interprete = interpretes.find((i) => i.origen === evento.origen);
    const resultado = interprete?.interpretar({ origen: evento.origen, titulo, texto }) ?? {
      tipo: "no_reconocido" as const,
    };

    if (resultado.tipo === "ignorado") return "ignorado";
    if (resultado.tipo === "pago") {
      const { pagador, montoCentimos, codigo } = resultado;
      return repositorio.guardarPago(evento, { pagador, montoCentimos, codigo });
    }
    const guardado = await repositorio.guardarNoReconocido(evento, { titulo, texto });
    return guardado === "guardado" ? "no_reconocido" : guardado;
  };
}
