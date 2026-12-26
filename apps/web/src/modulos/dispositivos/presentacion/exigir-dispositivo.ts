import { ErrorHttp } from "../../../compartido/http/http";
import type { ControlarAcceso } from "../aplicacion/controlar-acceso";

/** Devuelve el id del dispositivo o corta con 401 o 429. */
export async function exigirDispositivo(solicitud: Request, controlar: ControlarAcceso): Promise<string> {
  const credencial = /^Bearer (\S+)$/i.exec(solicitud.headers.get("authorization") ?? "")?.[1] ?? null;
  // Vercel escribe x-real-ip; quien llama no puede falsificarla allí.
  const ip = solicitud.headers.get("x-real-ip") ?? "desconocida";

  const acceso = await controlar(credencial, ip);
  if (acceso.tipo === "limite") throw new ErrorHttp(429, "demasiadas_solicitudes", { "Retry-After": "60" });
  if (acceso.tipo === "credencial_invalida") throw credencialInvalida();
  return acceso.dispositivoId;
}

export const credencialInvalida = () => new ErrorHttp(401, "credencial_invalida");
