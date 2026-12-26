import { revalidatePath } from "next/cache";
import { SinPermiso } from "../modulos/administracion/aplicacion/puertos";
import { crearAdministracionSupabase, crearCuentasSupabase } from "../modulos/administracion/infraestructura/administracion-supabase";
import { clienteServidor } from "./servidor";
import { leerSesion } from "./sesion";

export const administracion = crearAdministracionSupabase(clienteServidor);
export const cuentas = crearCuentasSupabase(clienteServidor);

/** Comprueba la sesión y traduce los errores. El permiso lo decide la base. */
export async function accionProtegida<T>(accion: (actorId: string) => Promise<T>): Promise<T | { error: string }> {
  const { usuarioId, dosPasos, debeCambiarClave } = await leerSesion();
  if (!usuarioId) return { error: "Tu sesión terminó. Ingresa otra vez." };
  if (debeCambiarClave) return { error: "Primero cambia tu contraseña temporal." };
  try {
    // Un superadmin puede actuar en cualquier negocio: siempre con dos pasos.
    if (!dosPasos && (await administracion.esSuperadmin(usuarioId))) {
      return { error: "Completa la verificación en dos pasos en el panel de superadmin." };
    }
    const resultado = await accion(usuarioId);
    revalidatePath("/", "layout");
    return resultado;
  } catch (error) {
    if (error instanceof SinPermiso) return { error: "No tienes permiso para hacer esto." };
    console.error("Falla en una acción:", error instanceof Error ? error.message : "desconocida");
    return { error: "No se pudo completar. Intenta otra vez." };
  }
}
