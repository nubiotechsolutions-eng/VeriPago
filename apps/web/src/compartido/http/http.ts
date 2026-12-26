/** Error que la API devuelve tal cual, sin detalles internos. */
export class ErrorHttp extends Error {
  constructor(
    readonly estado: number,
    readonly codigo: string,
    readonly encabezados: Record<string, string> = {},
  ) {
    super(codigo);
  }
}

export function responder(cuerpo: unknown, estado = 200, encabezados: Record<string, string> = {}) {
  return Response.json(cuerpo, {
    status: estado,
    headers: { "Cache-Control": "no-store", ...encabezados },
  });
}

/** Vercel escribe x-real-ip; quien llama no puede falsificarla allí. */
export const ipDe = (solicitud: Request) => solicitud.headers.get("x-real-ip") ?? "desconocida";

/** Convierte los errores en respuestas. Los inesperados son 503: el lector reintenta. */
export function conErrores(manejar: (solicitud: Request) => Promise<Response>) {
  return async (solicitud: Request): Promise<Response> => {
    try {
      return await manejar(solicitud);
    } catch (error) {
      if (error instanceof ErrorHttp) {
        return responder({ error: error.codigo }, error.estado, error.encabezados);
      }
      console.error("Falla en la API:", error instanceof Error ? error.message : "desconocida");
      return responder({ error: "falla_temporal" }, 503, { "Retry-After": "5" });
    }
  };
}

/** Lee el cuerpo y corta apenas supera el máximo, sin confiar en Content-Length. */
export async function leerTexto(solicitud: Request, maximoBytes: number): Promise<string> {
  const partes: Uint8Array[] = [];
  let total = 0;
  if (solicitud.body) {
    for await (const parte of solicitud.body as unknown as AsyncIterable<Uint8Array>) {
      total += parte.byteLength;
      if (total > maximoBytes) throw new ErrorHttp(400, "cuerpo_demasiado_grande");
      partes.push(parte);
    }
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(partes));
  } catch {
    throw new ErrorHttp(400, "texto_invalido");
  }
}

export function leerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErrorHttp(400, "json_invalido");
  }
}
