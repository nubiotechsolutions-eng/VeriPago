import { createHash } from "node:crypto";
import { crearBloqueosSupabase } from "../modulos/dispositivos/infraestructura/bloqueos-supabase";
import { crearDispositivosSupabase } from "../modulos/dispositivos/infraestructura/dispositivos-supabase";
import { clienteServidor } from "./servidor";

const limitador = crearDispositivosSupabase(clienteServidor);
export const bloqueos = crearBloqueosSupabase(clienteServidor);

/** Resume los datos: en la base no quedan direcciones IP. */
export const claveDe = (tipo: string, ...datos: string[]) =>
  `${tipo}:${createHash("sha256").update(datos.join("\n")).digest("hex")}`;

/** Tope por persona y por minuto: una cuenta robada o un programa no pueden abusar. */
export const permitirPersona = (accion: "accion" | "descarga", usuarioId: string) =>
  limitador.permitir(`${accion}:${usuarioId}`, accion === "accion" ? 60 : 10, 60);
