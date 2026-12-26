"use server";

import { cuentas } from "./administracion";
import { leerSesion } from "./sesion";

/** Solo para reemplazar una contraseña temporal. Devuelve el error, o nulo. */
export async function cambiarMiClave(clave: string): Promise<string | null> {
  const { usuarioId, debeCambiarClave } = await leerSesion();
  if (!usuarioId || !debeCambiarClave) return "Tu sesión terminó. Ingresa otra vez.";
  if (typeof clave !== "string" || clave.length < 12 || clave.length > 72 || !/\p{L}/u.test(clave) || !/\d/.test(clave)) {
    return "Usa al menos 12 caracteres, con letras y números.";
  }
  try {
    await cuentas.cambiarClave(usuarioId, clave, false);
    return null;
  } catch {
    return "No se pudo cambiar. Prueba con otra contraseña.";
  }
}
