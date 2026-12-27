import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { CON_TURNOS } from "../compartido/config/producto";
import { diaDeLima, sumarDias } from "../compartido/fechas/fechas";
import { leerRango } from "../compartido/fechas/rango";
import { aCsv, leerFiltros, POR_PAGINA } from "../modulos/pagos";
import { buscarPagos, nombrarSucursales } from "../modulos/pagos/infraestructura/historial-supabase";
import { leerCierres, leerVendedores, MAXIMO_TURNOS } from "../modulos/turnos/infraestructura/cierres-supabase";
import { leerCaja, leerDesactivados, leerPanel, leerSucursalesPropias, leerUltimosPagos } from "../modulos/negocios/infraestructura/panel-supabase";
import { crearVinculacionSupabase } from "../modulos/terminales/infraestructura/terminales-supabase";
import { mostrarCodigoVendedor } from "./accesos";
import { administracion } from "./administracion";
import { permitirPersona } from "./limites";
import { clienteServidor, entorno } from "./servidor";
import { leerSesion } from "./sesion";

async function exigirSesion() {
  const sesion = await leerSesion();
  if (!sesion.usuarioId) redirect("/ingresar");
  if (sesion.debeCambiarClave) redirect("/cambiar-clave");
  return { ...sesion, usuarioId: sesion.usuarioId };
}

/** Para avisar de un pago en cualquier sección del panel. Nulo si no hay una sesión lista. */
export async function abrirAvisos() {
  const { cliente, usuarioId, debeCambiarClave } = await leerSesion();
  if (!usuarioId || debeCambiarClave) return null;
  const sucursales = await leerSucursalesPropias(cliente, usuarioId);
  return { sucursales: sucursales.map((s) => s.id), ultimos: await leerUltimosPagos(cliente, sucursales), ahora: new Date().toISOString() };
}

export async function abrirPanel() {
  const { cliente, usuarioId, correo } = await exigirSesion();
  const [leidos, desactivados, superadmin] = await Promise.all([
    leerPanel(cliente, usuarioId),
    leerDesactivados(cliente),
    administracion.esSuperadmin(usuarioId),
  ]);
  // Solo de las sucursales que RLS dejó ver a esta persona.
  const codigos = await crearVinculacionSupabase(clienteServidor).leerCodigos(leidos.flatMap((n) => n.sucursales.map((s) => s.id)));
  const negocios = await Promise.all(leidos.map(async (n) => ({
    ...n,
    sucursales: await Promise.all(n.sucursales.map(async (s) => {
      const [propios, porUsar] = [codigos.filter((c) => c.terminalId !== null), codigos.filter((c) => c.terminalId === null && c.sucursalId === s.id)];
      return {
        ...s,
        cajas: await Promise.all(s.cajas.map(async (c) => {
          const codigo = propios.find((x) => x.terminalId === c.id);
          return { ...c, acceso: codigo ? (await mostrarCodigoVendedor(codigo)).acceso : null };
        })),
        codigos: await Promise.all(porUsar.map(mostrarCodigoVendedor)),
      };
    })),
  })));
  if (superadmin && negocios.length === 0) redirect("/superadmin");
  return { negocios, acceso: { superadmin, correo, desactivados, sinAcceso: negocios.length === 0 }, ahora: new Date().toISOString() };
}

async function abrirSeccion() {
  const { cliente, usuarioId, correo } = await exigirSesion();
  const [sucursales, desactivados, superadmin] = await Promise.all([
    leerSucursalesPropias(cliente, usuarioId), leerDesactivados(cliente), administracion.esSuperadmin(usuarioId),
  ]);
  return { cliente, acceso: { superadmin, correo, desactivados, sinAcceso: sucursales.length === 0 }, sucursales, hoy: diaDeLima(new Date()) };
}

type Parametros = Record<string, unknown>;

export async function abrirPagos(parametros: Parametros) {
  const { cliente, ...datos } = await abrirSeccion();
  const filtros = leerFiltros(parametros, datos.hoy);
  const historial = await buscarPagos(cliente, filtros, { limite: POR_PAGINA, salto: (filtros.pagina - 1) * POR_PAGINA });
  const pagos = await nombrarSucursales(cliente, historial.pagos, datos.sucursales);
  return { ...datos, filtros, historial: { ...historial, pagos } };
}

/** Trae todo el rango por tramos: un reporte incompleto sería peor que ninguno. Nulo si pidió demasiados. */
export async function descargarPagos(parametros: Parametros) {
  const { cliente, usuarioId } = await exigirSesion();
  if (!(await permitirPersona("descarga", usuarioId))) return null;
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

/** Para una caja ajena o que ya se quitó, la página no existe. */
export async function abrirCajaDelPanel(id: string) {
  const { cliente, acceso, sucursales, hoy } = await abrirSeccion();
  const caja = z.uuid().safeParse(id).success ? await leerCaja(cliente, sucursales, id) : null;
  if (!caja) notFound();
  return { acceso, caja, turnos: CON_TURNOS ? await leerCierres(cliente, { desde: sumarDias(hoy, -6), hasta: hoy }, caja.sucursalId, id) : [] };
}

export async function abrirEquipo() {
  const { cliente, acceso, sucursales } = await abrirSeccion();
  return { acceso, sucursales, vendedores: await leerVendedores(cliente, sucursales.map((s) => s.id)) };
}

/** Para quien no es superadmin, la página no existe. */
export async function abrirSuperadmin() {
  const { usuarioId } = await exigirSesion();
  if (!(await administracion.esSuperadmin(usuarioId))) notFound();
  const [negocios, bloqueos] = await Promise.all([administracion.listarNegocios(usuarioId), administracion.listarBloqueos(usuarioId)]);
  return {
    negocios, bloqueos,
    urlIngreso: new URL("/ingresar", entorno.NEXT_PUBLIC_APP_URL).href,
  };
}
