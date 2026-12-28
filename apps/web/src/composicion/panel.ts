"use server";

import { z } from "zod";
import type { CredencialLector } from "../modulos/negocios";
import { credencialVigente, siguienteCredencial } from "../modulos/dispositivos/aplicacion/credencial";
import { crearDispositivosSupabase } from "../modulos/dispositivos/infraestructura/dispositivos-supabase";
import { negocioDeSucursalPropia } from "../modulos/negocios/infraestructura/panel-supabase";
import { crearGenerarCodigoCaja, nuevoCodigo } from "../modulos/terminales/aplicacion/vincular-caja";
import { crearVinculacionSupabase } from "../modulos/terminales/infraestructura/terminales-supabase";
import { conexion } from "./accesos";
import { accionProtegida, administracion } from "./administracion";
import { clienteServidor, entorno } from "./servidor";
import { leerSesion } from "./sesion";

const esquema = z.object({ sucursalId: z.uuid(), nombre: z.string().trim().min(1).max(80) });

/** Es una puerta pública: comprueba sesión y propiedad cada vez que se llama. */
export async function crearCodigoCaja(sucursalId: string, nombre: string): Promise<{ error: string } | null> {
  const datos = esquema.safeParse({ sucursalId, nombre });
  if (!datos.success) return { error: "Revisa el nombre del vendedor." };

  return accionProtegida(async (usuarioId) => {
    const { cliente } = await leerSesion();
    const negocioId = await negocioDeSucursalPropia(cliente, usuarioId, datos.data.sucursalId);
    if (!negocioId) return { error: "No puedes agregar vendedores en esta sucursal." };
    if (!(await crearDispositivosSupabase(clienteServidor).permitir(`codigo:${usuarioId}`, 10, 60))) {
      return { error: "Creaste muchos códigos. Espera un minuto." };
    }
    await crearGenerarCodigoCaja(entorno.SUPABASE_SECRET_KEY, crearVinculacionSupabase(clienteServidor))({
      ...datos.data, negocioId,
    });
    return null;
  });
}

const uuid = z.uuid();
const nombre = z.string().trim().min(1).max(120);
const direccion = z.string().trim().max(200).transform((v) => v || null);

export async function crearSucursal(negocioId: string, nombreSucursal: string, direccionSucursal: string) {
  const datos = z.object({ negocioId: uuid, nombre, direccion })
    .safeParse({ negocioId, nombre: nombreSucursal, direccion: direccionSucursal });
  if (!datos.success) return { error: "Revisa el nombre y la dirección." };
  return accionProtegida(async (actor) => {
    await administracion.crearSucursal(actor, datos.data);
    return null;
  });
}

/** Como sale en Yape. Vacío deja de compararlo. */
export async function guardarNombreYape(sucursalId: string, nombreYape: string) {
  const datos = z.object({ sucursalId: uuid, nombre: z.string().trim().max(80) }).safeParse({ sucursalId, nombre: nombreYape });
  if (!datos.success) return { error: "Revisa el nombre." };
  return accionProtegida(async (actor) => {
    await administracion.guardarNombreYape(actor, datos.data);
    return null;
  });
}

export async function vincularLector(sucursalId: string): Promise<CredencialLector | { error: string }> {
  if (!uuid.safeParse(sucursalId).success) return { error: "Sucursal inválida." };
  return accionProtegida(async (actor) => {
    const { credencial, hash } = await siguienteCredencial(
      entorno.SUPABASE_SECRET_KEY, crearDispositivosSupabase(clienteServidor), sucursalId,
    );
    await administracion.vincularLector(actor, { sucursalId, nombre: "Celular del dueño", hash });
    return conexion(credencial);
  });
}

/** Solo el dueño de la sucursal. No cambia nada. */
export async function verConexion(sucursalId: string): Promise<CredencialLector | { error: string }> {
  if (!uuid.safeParse(sucursalId).success) return { error: "Sucursal inválida." };
  return accionProtegida(async (usuarioId) => {
    const { cliente } = await leerSesion();
    if (!(await negocioDeSucursalPropia(cliente, usuarioId, sucursalId))) return { error: "No tienes permiso para hacer esto." };
    const credencial = await credencialVigente(entorno.SUPABASE_SECRET_KEY, crearDispositivosSupabase(clienteServidor), sucursalId);
    return credencial
      ? conexion(credencial)
      : { error: "Este celular se vinculó antes de esta mejora. Pulsa Cambiar celular una vez y desde entonces podrás verla siempre." };
  });
}

export async function revocarLector(id: string) {
  if (!uuid.safeParse(id).success) return { error: "Celular inválido." };
  return accionProtegida(async (actor) => {
    await administracion.revocarLector(actor, id);
    return null;
  });
}

export async function revocarCaja(id: string) {
  if (!uuid.safeParse(id).success) return { error: "Vendedor inválido." };
  return accionProtegida(async (actor) => {
    await administracion.revocarCaja(actor, id);
    return null;
  });
}

/** El equipo vinculado sigue; el código anterior deja de servir. */
export async function cambiarCodigo(cajaId: string) {
  if (!uuid.safeParse(cajaId).success) return { error: "Vendedor inválido." };
  return accionProtegida(async (actor) => {
    if (!(await crearDispositivosSupabase(clienteServidor).permitir(`codigo:${actor}`, 10, 60))) {
      return { error: "Creaste muchos códigos. Espera un minuto." };
    }
    const { id, hash } = nuevoCodigo(entorno.SUPABASE_SECRET_KEY);
    await administracion.cambiarCodigo(actor, { cajaId, id, hash });
    return null;
  });
}

export async function anularCodigo(id: string) {
  if (!uuid.safeParse(id).success) return { error: "Código inválido." };
  return accionProtegida(async (actor) => {
    await administracion.anularCodigo(actor, id);
    return null;
  });
}

/** Si una caja lo atendió antes, no es un error: ya está atendido. */
export async function confirmarPago(id: string) {
  if (!uuid.safeParse(id).success) return { error: "Pago inválido." };
  return accionProtegida(async (actor) => {
    await administracion.confirmarPago(actor, id);
    return null;
  });
}

export async function crearVendedor(sucursalId: string, nombreVendedor: string) {
  const datos = esquema.safeParse({ sucursalId, nombre: nombreVendedor });
  if (!datos.success) return { error: "Revisa el nombre del vendedor." };
  return accionProtegida(async (actor) => {
    await administracion.crearVendedor(actor, datos.data);
    return null;
  });
}

export async function quitarVendedor(id: string) {
  if (!uuid.safeParse(id).success) return { error: "Vendedor inválido." };
  return accionProtegida(async (actor) => {
    await administracion.quitarVendedor(actor, id);
    return null;
  });
}

export async function cerrarTurnoSinConteo(id: string, motivo: string) {
  const datos = z.object({ id: uuid, motivo: z.string().trim().min(1).max(500) }).safeParse({ id, motivo });
  if (!datos.success) return { error: "Escribe el motivo." };
  return accionProtegida(async (actor) => {
    await administracion.cerrarTurnoSinConteo(actor, datos.data);
    return null;
  });
}
