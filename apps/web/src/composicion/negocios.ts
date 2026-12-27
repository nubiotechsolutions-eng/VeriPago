import { notFound, redirect } from "next/navigation";
import { diaDeLima } from "../compartido/fechas/fechas";
import { leerRango } from "../compartido/fechas/rango";
import { aCsv, leerFiltros, POR_PAGINA } from "../modulos/pagos";
import { buscarPagos } from "../modulos/pagos/infraestructura/historial-supabase";
import { leerCierres, leerVendedores, MAXIMO_TURNOS } from "../modulos/turnos/infraestructura/cierres-supabase";
import { leerPanel, leerSucursalesPropias } from "../modulos/negocios/infraestructura/panel-supabase";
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
  const { cliente, usuarioId, correo } = await exigirSesion();
  const [negocios, superadmin] = await Promise.all([
    leerPanel(cliente, usuarioId),
    administracion.esSuperadmin(usuarioId),
  ]);
  if (superadmin && negocios.length === 0) redirect("/superadmin");
  return { negocios, superadmin, correo, ahora: new Date().toISOString() };
}

async function abrirSeccion() {
  const { cliente, usuarioId, correo } = await exigirSesion();
  const [sucursales, superadmin] = await Promise.all([leerSucursalesPropias(cliente, usuarioId), administracion.esSuperadmin(usuarioId)]);
  return { cliente, correo, superadmin, sucursales, hoy: diaDeLima(new Date()) };
}

type Parametros = Record<string, unknown>;

export async function abrirPagos(parametros: Parametros) {
  const { cliente, ...datos } = await abrirSeccion();
  const filtros = leerFiltros(parametros, datos.hoy);
  const historial = await buscarPagos(cliente, filtros, { limite: POR_PAGINA, salto: (filtros.pagina - 1) * POR_PAGINA });
  return { ...datos, filtros, historial };
}

/** Trae todo el rango por tramos: un reporte incompleto sería peor que ninguno. */
export async function descargarPagos(parametros: Parametros) {
  const { cliente } = await exigirSesion();
  const filtros = leerFiltros(parametros, diaDeLima(new Date()));
  const TRAMO = 5000;
  const pagos = [];
  for (;;) {
    const parte = await buscarPagos(cliente, filtros, { limite: TRAMO, salto: pagos.length });
    pagos.push(...parte.pagos);
    if (parte.pagos.length < TRAMO) break;
  }
  return { csv: aCsv(pagos), nombre: `pagos-${filtros.desde}-a-${filtros.hasta}.csv` };
}

export async function abrirCierres(parametros: Parametros) {
  const { cliente, ...datos } = await abrirSeccion();
  const rango = leerRango(parametros.desde, parametros.hasta, datos.hoy);
  const sucursal = datos.sucursales.find((s) => s.id === parametros.sucursal)?.id ?? "";
  return { ...datos, rango, sucursal, maximo: MAXIMO_TURNOS, turnos: await leerCierres(cliente, rango, sucursal) };
}

export async function abrirEquipo() {
  const { cliente, correo, superadmin, sucursales } = await abrirSeccion();
  return { correo, superadmin, sucursales, vendedores: await leerVendedores(cliente, sucursales.map((s) => s.id)) };
}

/** Para quien no es superadmin, la página no existe. */
export async function abrirSuperadmin() {
  const { usuarioId } = await exigirSesion();
  if (!(await administracion.esSuperadmin(usuarioId))) notFound();
  return {
    negocios: await administracion.listarNegocios(usuarioId),
    urlIngreso: new URL("/ingresar", entorno.NEXT_PUBLIC_APP_URL).href,
  };
}
