import { z } from "zod";
import { conErrores, ErrorHttp, leerJson, leerTexto, responder } from "../../../compartido/http/http";
import type { ControlarAcceso } from "../aplicacion/controlar-acceso";
import type { RepositorioDispositivos } from "../aplicacion/puertos";
import { credencialInvalida, exigirDispositivo } from "./exigir-dispositivo";

const esquema = z.object({
  versionApp: z.string().min(1).max(30).optional(),
  bateria: z.int().min(0).max(100).optional(),
  permisoNotificaciones: z.boolean().optional(),
});

export function crearRutaSenal(
  controlar: ControlarAcceso,
  dispositivos: Pick<RepositorioDispositivos, "registrarSenal">,
) {
  return conErrores(async (solicitud) => {
    const dispositivoId = await exigirDispositivo(solicitud, controlar);
    // MacroDroid puede enviar la señal sin cuerpo.
    const texto = await leerTexto(solicitud, 1024);
    const datos = esquema.safeParse(texto.trim() ? leerJson(texto) : {});
    if (!datos.success) throw new ErrorHttp(400, "solicitud_invalida");

    if (!(await dispositivos.registrarSenal(dispositivoId, datos.data))) throw credencialInvalida();
    return responder({ estado: "recibida" });
  });
}
