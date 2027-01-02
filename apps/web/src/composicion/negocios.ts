import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { CON_TURNOS } from "../compartido/config/producto";
import { diaDeLima, sumarDias } from "../compartido/fechas/fechas";
import { leerRango } from "../compartido/fechas/rango";
import { aCsv, leerFiltros, POR_PAGINA } from "../modulos/pagos";
import { buscarPagos, nombrarSucursales } from "../modulos/pagos/infraestructura/historial-supabase";
import { leerCierres, leerVendedores, MAXIMO_TURNOS } from "../modulos/turnos/infraestructura/cierres-supabase";
import { leerCaja, leerDesactivados, leerPanel, leerPropios, leerUltimosPagos } from "../modulos/negocios/infraestructura/panel-supabase";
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

// El marco y la página lo piden a la vez al abrir el panel: se consulta una sola vez.
const propios = cache(leerPropios);

/** Menú, cuenta y avisos de pago: lo común a todas las secciones. */
export async function abrirMarco() {
  const { cliente, usuarioId, correo } = await exigirSesion();
  const [{ negocios, sucursales }, desactivados, superadmin] = await Promise.all([
    propios(cliente, usuarioId), leerDesactivados(cliente), administracion.esSuperadmin(usuarioId),
  ]);
  if (superadmin && negocios === 0) redirect("/superadmin");
  return {
    acceso: { superadmin, correo, desactivados, sinAcceso: negocios === 0 },
    avisos: { sucursales: sucursales.map((s) => s.id), ultimos: await leerUltimosPagos(cliente, sucursales), ahora: new Date().toISOString() },
  };
}

const codigosDe = (sucursalIds: string[]) => crearVinculacionSupabase(clienteServidor).leerCodigos(sucursalIds);

/** Los códigos solo se buscan donde no hay vendedores vinculados: Inicio pregunta si falta agregar al primero. */
export async function abrirPanel() {
  const { cliente, usuarioId } = await exigirSesion();
  const leidos = await leerPanel(cliente, usuarioId, { conPagos: true });
  const codigos = await codigosDe(leidos.flatMap((n) => n.sucursales.filter((s) => s.cajas.length === 0).map((s) => s.id)));
  const negocios = leidos.map((n) => ({
    ...n, sucursales: n.sucursales.map((s) => ({ ...s, sinVendedores: s.cajas.length === 0 && !codigos.some((c) => c.terminalId === null && c.sucursalId === s.id) })),
  }));
  return { negocios, ahora: new Date().toISOString() };
}

export async function abrirSucursales() {
  const { cliente, usuarioId } = await exigirSesion();
  return { negocios: await leerPanel(cliente, usuarioId, { conPagos: false }), ahora: new Date().toISOString() };
}

/** La única sección que muestra los códigos, con su QR. */
export async function abrirVendedores() {
  const { cliente, usuarioId } = await exigirSesion();
  const leidos = await leerPanel(cliente, usuarioId, { conPagos: false });
  // Solo de las sucursales que RLS dejó ver a esta persona.
  const codigos = await codigosDe(leidos.flatMap((n) => n.sucursales.map((s) => s.id)));
  return Promise.all(leidos.map(async (n) => ({
    ...n,
    sucursales: await Promise.all(n.sucursales.map(async (s) => ({
      ...s,
      cajas: await Promise.all(s.cajas.map(async (c) => {
        const codigo = codigos.find((x) => x.terminalId === c.id);
        return { ...c, acceso: codigo ? (await mostrarCodigoVendedor(codigo)).acceso : null };
      })),
      codigos: await Promise.all(codigos.filter((c) => c.terminalId === null && c.sucursalId === s.id).map(mostrarCodigoVendedor)),
    }))),
  })));
}

async function abrirSeccion() {
  const { cliente, usuarioId } = await exigirSesion();
  return { cliente, sucursales: (await propios(cliente, usuarioId)).sucursales, hoy: diaDeLima(new Date()) };
}

type Parametros = Record<string, unknown>;

export async function abrirPagos(parametros: Parametros) {
  const { cliente, usuarioId } = await exigirSesion();
  const hoy = diaDeLima(new Date());
  const filtros = leerFiltros(parametros, hoy);
  const [{ sucursales }, historial] = await Promise.all([
    propios(cliente, usuarioId), buscarPagos(cliente, filtros, { limite: POR_PAGINA, salto: (filtros.pagina - 1) * POR_PAGINA }),
  ]);
  const pagos = await nombrarSucursales(cliente, historial.pagos, sucursales);
  return { sucursales, hoy, filtros, historial: { ...historial, pagos } };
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
  const { cliente, sucursales, hoy } = await abrirSeccion();
  const caja = z.uuid().safeParse(id).success ? await leerCaja(cliente, sucursales, id) : null;
  if (!caja) notFound();
  return { caja, turnos: CON_TURNOS ? await leerCierres(cliente, { desde: sumarDias(hoy, -6), hasta: hoy }, caja.sucursalId, id) : [] };
}

export async function abrirEquipo() {
  const { cliente, sucursales } = await abrirSeccion();
  return { sucursales, vendedores: await leerVendedores(cliente, sucursales.map((s) => s.id)) };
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
