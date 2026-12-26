import { notFound, redirect } from "next/navigation";
import { leerPanel } from "../modulos/negocios/infraestructura/panel-supabase";
import { administracion } from "./administracion";
import { entorno } from "./servidor";
import { leerSesion } from "./sesion";

async function exigirSesion() {
  const sesion = await leerSesion();
  if (!sesion.usuarioId) redirect("/ingresar");
  if (sesion.debeCambiarClave) redirect("/cambiar-clave");
  return { ...sesion, usuarioId: sesion.usuarioId };
}

export async function abrirPanel() {
  const { cliente, usuarioId } = await exigirSesion();
  const [negocios, superadmin] = await Promise.all([
    leerPanel(cliente, usuarioId),
    administracion.esSuperadmin(usuarioId),
  ]);
  if (superadmin && negocios.length === 0) redirect("/superadmin");
  return { negocios, superadmin };
}

/** Para quien no es superadmin, la página no existe. Nulo si faltan los dos pasos. */
export async function abrirSuperadmin() {
  const { usuarioId, dosPasos } = await exigirSesion();
  if (!(await administracion.esSuperadmin(usuarioId))) notFound();
  if (!dosPasos) return null;
  return {
    negocios: await administracion.listarNegocios(usuarioId),
    urlIngreso: new URL("/ingresar", entorno.NEXT_PUBLIC_APP_URL).href,
  };
}
