import { createHash } from "node:crypto";
import { z } from "zod";
import { conErrores, ErrorHttp, ipDe, leerJson, leerTexto, responder } from "../../../compartido/http/http";
import { leerCodigo } from "../../../compartido/vinculacion/codigo";
import type { LimitadorSolicitudes } from "../../dispositivos";
import type { VincularCaja } from "../aplicacion/vincular-caja";

const POR_IP = 20;
const esquema = z.object({ codigo: z.string().max(40) });

export function crearRutaVinculacion(limitador: LimitadorSolicitudes, vincular: VincularCaja) {
  return conErrores(async (solicitud) => {
    const ip = createHash("sha256").update(ipDe(solicitud)).digest("hex");
    if (!(await limitador.permitir(`vincular:${ip}`, POR_IP, 60))) {
      throw new ErrorHttp(429, "demasiadas_solicitudes", { "Retry-After": "60" });
    }
    const datos = esquema.safeParse(leerJson(await leerTexto(solicitud, 1024)));
    const codigo = datos.success ? leerCodigo(datos.data.codigo) : null;
    const sesion = codigo ? await vincular(codigo) : null;
    // La misma respuesta para inexistente, usado y vencido.
    if (!sesion) throw new ErrorHttp(400, "codigo_invalido");
    return responder(sesion);
  });
}
