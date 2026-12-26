"use server";

import QRCode from "qrcode";
import { z } from "zod";
import { enlaceCaja } from "../compartido/vinculacion/codigo";
import type { CodigoCaja, CredencialLector } from "../modulos/negocios";
import { crearCredencial } from "../modulos/dispositivos/aplicacion/credencial";
import { crearDispositivosSupabase } from "../modulos/dispositivos/infraestructura/dispositivos-supabase";
import { negocioDeSucursalPropia } from "../modulos/negocios/infraestructura/panel-supabase";
import { crearGenerarCodigoCaja } from "../modulos/terminales/aplicacion/vincular-caja";
import { crearVinculacionSupabase } from "../modulos/terminales/infraestructura/terminales-supabase";
import { accionProtegida, administracion } from "./administracion";
import { clienteServidor, entorno } from "./servidor";
import { leerSesion } from "./sesion";

const esquema = z.object({ sucursalId: z.uuid(), nombre: z.string().trim().min(1).max(80) });

/** Es una puerta pública: comprueba sesión y propiedad cada vez que se llama. */
export async function crearCodigoCaja(sucursalId: string, nombre: string): Promise<CodigoCaja | { error: string }> {
  const datos = esquema.safeParse({ sucursalId, nombre });
  if (!datos.success) return { error: "Revisa el nombre de la caja." };

  return accionProtegida(async (usuarioId) => {
    const { cliente } = await leerSesion();
    const negocioId = await negocioDeSucursalPropia(cliente, usuarioId, datos.data.sucursalId);
    if (!negocioId) return { error: "No puedes vincular cajas en esta sucursal." };
    if (!(await crearDispositivosSupabase(clienteServidor).permitir(`codigo:${usuarioId}`, 10, 60))) {
      return { error: "Creaste muchos códigos. Espera un minuto." };
    }
    const { codigo, venceEn } = await crearGenerarCodigoCaja(crearVinculacionSupabase(clienteServidor))({
      ...datos.data, negocioId,
    });
    const enlace = enlaceCaja(entorno.NEXT_PUBLIC_APP_URL, codigo);
    return { codigo, venceEn, enlace, qr: await QRCode.toDataURL(enlace, { width: 480, margin: 2 }) };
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

export async function vincularLector(sucursalId: string): Promise<CredencialLector | { error: string }> {
  if (!uuid.safeParse(sucursalId).success) return { error: "Sucursal inválida." };
  return accionProtegida(async (actor) => {
    const { credencial, hash } = crearCredencial();
    await administracion.vincularLector(actor, { sucursalId, nombre: "Celular del dueño", hash });
    const base = new URL(entorno.NEXT_PUBLIC_APP_URL).origin;
    return { credencial, urlAviso: `${base}/api/v1/macrodroid`, urlSenal: `${base}/api/v1/senal` };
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
  if (!uuid.safeParse(id).success) return { error: "Caja inválida." };
  return accionProtegida(async (actor) => {
    await administracion.revocarCaja(actor, id);
    return null;
  });
}
