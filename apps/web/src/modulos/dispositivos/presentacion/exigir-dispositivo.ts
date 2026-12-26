import { ErrorHttp, ipDe } from "../../../compartido/http/http";
import type { ControlarAcceso } from "../aplicacion/controlar-acceso";

/** Devuelve el id del dispositivo o corta con 401 o 429. */
export async function exigirDispositivo(solicitud: Request, controlar: ControlarAcceso): Promise<string> {
  const credencial = /^Bearer (\S+)$/i.exec(solicitud.headers.get("authorization") ?? "")?.[1] ?? null;
  const acceso = await controlar(credencial, ipDe(solicitud));
  if (acceso.tipo === "limite") throw new ErrorHttp(429, "demasiadas_solicitudes", { "Retry-After": "60" });
  if (acceso.tipo === "credencial_invalida") throw credencialInvalida();
  return acceso.dispositivoId;
}

export const credencialInvalida = () => new ErrorHttp(401, "credencial_invalida");
