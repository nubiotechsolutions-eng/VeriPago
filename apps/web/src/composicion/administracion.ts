import { revalidatePath } from "next/cache";
import { NombreRepetido, SinPermiso } from "../modulos/administracion/aplicacion/puertos";
import { crearAdministracionSupabase, crearCuentasSupabase } from "../modulos/administracion/infraestructura/administracion-supabase";
import { permitirPersona } from "./limites";
import { clienteServidor } from "./servidor";
import { leerSesion } from "./sesion";

export const administracion = crearAdministracionSupabase(clienteServidor);
export const cuentas = crearCuentasSupabase(clienteServidor);

/** Comprueba la sesión y traduce los errores. El permiso lo decide la base. */
export async function accionProtegida<T>(accion: (actorId: string) => Promise<T>): Promise<T | { error: string }> {
  const { usuarioId, debeCambiarClave } = await leerSesion();
  if (!usuarioId) return { error: "Tu sesión terminó. Ingresa otra vez." };
  if (debeCambiarClave) return { error: "Primero cambia tu contraseña temporal." };
  try {
    if (!(await permitirPersona("accion", usuarioId))) return { error: "Hiciste muchos cambios seguidos. Espera un minuto." };
    const resultado = await accion(usuarioId);
    revalidatePath("/", "layout");
    return resultado;
  } catch (error) {
    if (error instanceof SinPermiso) return { error: "No tienes permiso para hacer esto." };
    if (error instanceof NombreRepetido) return { error: "Ya existe uno con ese nombre. Usa otro." };
    console.error("Falla en una acción:", error instanceof Error ? error.message : "desconocida");
    return { error: "No se pudo completar. Intenta otra vez." };
  }
}
