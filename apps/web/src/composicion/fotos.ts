import { after } from "next/server";
import { z } from "zod";
import { crearFotosSupabase } from "../modulos/pagos/infraestructura/fotos-supabase";
import { permitirPersona } from "./limites";
import { clienteServidor } from "./servidor";
import { leerSesion } from "./sesion";

export const fotos = crearFotosSupabase(clienteServidor);
const MAXIMO = 1_048_576;
const responder = (estado: number) => new Response(null, { status: estado, headers: { "Cache-Control": "no-store" } });

/** La envía la pantalla del vendedor al confirmar. Es pública: comprueba la sesión y que el pago sea suyo. */
export async function guardarFoto(solicitud: Request): Promise<Response> {
  const token = /^Bearer (.+)$/.exec(solicitud.headers.get("Authorization") ?? "")?.[1];
  const intento = z.uuid().safeParse(new URL(solicitud.url).searchParams.get("intento"));
  if (!token) return responder(401);
  if (!intento.success || Number(solicitud.headers.get("Content-Length") ?? 0) > MAXIMO) return responder(400);
  const { data } = await clienteServidor.auth.getClaims(token).catch(() => ({ data: null }));
  const usuarioId = data?.claims.sub;
  if (!usuarioId) return responder(401);
  if (!(await permitirPersona("accion", usuarioId))) return responder(429);

  const foto = await solicitud.arrayBuffer();
  const [a, b, c] = new Uint8Array(foto.slice(0, 3));
  if (foto.byteLength > MAXIMO || a !== 0xff || b !== 0xd8 || c !== 0xff) return responder(400);
  try {
    if (!(await fotos.guardar(usuarioId, intento.data, foto))) return responder(404);
  } catch (error) {
    console.error("Falla al guardar una foto:", error instanceof Error ? error.message : "desconocida");
    return responder(500);
  }
  after(() => fotos.borrarVencidas().catch((e: unknown) => console.error("Falla al borrar fotos:", e instanceof Error ? e.message : "desconocida")));
  return responder(204);
}

/** Para el administrador del negocio. Con ?descargar=1 la guarda en su equipo. */
export async function verFoto(solicitud: Request, id: string): Promise<Response> {
  const { cliente, usuarioId, debeCambiarClave } = await leerSesion();
  if (!usuarioId || debeCambiarClave) return responder(401);
  const foto = z.uuid().safeParse(id).success ? await fotos.leer(cliente, id) : null;
  if (!foto) return responder(404);
  const modo = new URL(solicitud.url).searchParams.has("descargar") ? "attachment" : "inline";
  return new Response(foto, {
    headers: {
      "Content-Type": "image/jpeg", "Content-Disposition": `${modo}; filename="yape-${id.slice(0, 8)}.jpg"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    },
  });
}
