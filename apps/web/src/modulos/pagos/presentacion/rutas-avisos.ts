import { randomUUID } from "node:crypto";
import { z } from "zod";
import { conErrores, ErrorHttp, leerJson, leerTexto, responder } from "../../../compartido/http/http";
import { credencialInvalida, exigirDispositivo, type ControlarAcceso } from "../../dispositivos";
import type { EstadoAviso, RegistrarAviso } from "../aplicacion/registrar-aviso";

const MAXIMO_BYTES = 8 * 1024;
const titulo = z.string().max(200);
const texto = z.string().max(1000);

const esquemaAviso = z.object({
  eventoId: z.uuid(),
  origen: z.enum(["yape"]),
  titulo,
  texto,
  notificadoEn: z.iso.datetime({ offset: true }),
  versionApp: z.string().max(30).optional(),
});

function responderEstado(estado: EstadoAviso): Response {
  if (estado === "revocado") throw credencialInvalida();
  return responder({ estado }, estado === "no_reconocido" ? 202 : 200);
}

export function crearRutaAvisos(controlar: ControlarAcceso, registrar: RegistrarAviso) {
  return conErrores(async (solicitud) => {
    const dispositivoId = await exigirDispositivo(solicitud, controlar);
    const datos = esquemaAviso.safeParse(leerJson(await leerTexto(solicitud, MAXIMO_BYTES)));
    if (!datos.success) throw new ErrorHttp(400, "solicitud_invalida");

    const { eventoId, origen, titulo, texto, notificadoEn } = datos.data;
    return responderEstado(
      await registrar({
        dispositivoId, eventoId, origen, titulo, texto, notificadoEn,
        ventanaDuplicadosSegundos: null,
      }),
    );
  });
}

/**
 * Temporal, hasta la Fase 5. MacroDroid no conserva un eventoId ni escapa JSON,
 * así que envía texto simple: primera línea, título; el resto, el aviso.
 */
export function crearRutaMacrodroid(controlar: ControlarAcceso, registrar: RegistrarAviso) {
  return conErrores(async (solicitud) => {
    const dispositivoId = await exigirDispositivo(solicitud, controlar);
    const [primera = "", ...resto] = (await leerTexto(solicitud, MAXIMO_BYTES)).split(/\r?\n/);
    const datos = z.object({ titulo, texto }).safeParse({ titulo: primera, texto: resto.join("\n") });
    if (!datos.success) throw new ErrorHttp(400, "solicitud_invalida");

    return responderEstado(
      await registrar({
        ...datos.data,
        dispositivoId,
        eventoId: randomUUID(),
        origen: "yape",
        notificadoEn: null,
        ventanaDuplicadosSegundos: 120,
      }),
    );
  });
}
