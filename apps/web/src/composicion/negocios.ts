import { leerPanel } from "../modulos/negocios/infraestructura/panel-supabase";
import { leerSesion } from "./sesion";

/** Nulo si no hay sesión. */
export async function leerNegocios() {
  const { cliente, usuarioId } = await leerSesion();
  return usuarioId ? leerPanel(cliente, usuarioId) : null;
}
