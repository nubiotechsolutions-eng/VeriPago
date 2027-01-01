"use server";

import { z } from "zod";
import { crearDarDeAlta, crearRenovarClave } from "../modulos/administracion/aplicacion/dar-de-alta";
import type { AccesosSucursal } from "../modulos/administracion/aplicacion/puertos";
import { credencialVigente } from "../modulos/dispositivos/aplicacion/credencial";
import { crearDispositivosSupabase } from "../modulos/dispositivos/infraestructura/dispositivos-supabase";
import { crearGenerarCodigoCaja } from "../modulos/terminales/aplicacion/vincular-caja";
import { crearVinculacionSupabase } from "../modulos/terminales/infraestructura/terminales-supabase";
import { conexion, mostrarCodigoVendedor } from "./accesos";
import { accionProtegida, administracion, cuentas } from "./administracion";
import { fotos } from "./fotos";
import { clienteServidor, entorno } from "./servidor";

const esquemaAlta = z.object({
  nombre: z.string().trim().min(1).max(120),
  rubro: z.string().trim().max(80).transform((v) => v || null),
  sucursal: z.string().trim().min(1).max(120),
  correo: z.string().trim().toLowerCase().max(200).pipe(z.email()),
});

export async function crearNegocio(entrada: { nombre: string; rubro: string; sucursal: string; correo: string }) {
  const datos = esquemaAlta.safeParse(entrada);
  if (!datos.success) return { error: "Revisa los datos: el correo debe ser válido y los nombres no pueden estar vacíos." };
  return accionProtegida((actor) => crearDarDeAlta(administracion, cuentas)(actor, datos.data));
}

export async function renovarClave(negocioId: string, duenoId: string) {
  const datos = z.object({ negocioId: z.uuid(), duenoId: z.uuid() }).safeParse({ negocioId, duenoId });
  if (!datos.success) return { error: "Datos inválidos." };
  return accionProtegida((actor) => crearRenovarClave(administracion, cuentas)(actor, datos.data));
}

const esquemaBaja = z.object({ negocioId: z.uuid(), motivo: z.string().trim().min(1).max(500) });
const SIN_MOTIVO = { error: "Escribe el motivo." };

export async function desactivarNegocio(negocioId: string, motivo: string) {
  const datos = esquemaBaja.safeParse({ negocioId, motivo });
  if (!datos.success) return SIN_MOTIVO;
  return accionProtegida(async (actor) => {
    await administracion.desactivarNegocio(actor, datos.data);
    return null;
  });
}

export async function reactivarNegocio(negocioId: string, motivo: string) {
  const datos = esquemaBaja.safeParse({ negocioId, motivo });
  if (!datos.success) return SIN_MOTIVO;
  return accionProtegida(async (actor) => {
    await administracion.reactivarNegocio(actor, datos.data);
    return null;
  });
}

export async function eliminarNegocio(negocioId: string, nombre: string, motivo: string) {
  const datos = esquemaBaja.extend({ nombre: z.string().trim().min(1).max(120) }).safeParse({ negocioId, nombre, motivo });
  if (!datos.success) return { error: "Escribe el motivo y el nombre del negocio." };
  return accionProtegida(async (actor) => {
    const eliminadas = await administracion.eliminarNegocio(actor, datos.data);
    // La base ya comprobó el permiso. El negocio ya no existe: si esto falla, se anota y no se repite el borrado.
    await fotos.borrarDeNegocio(datos.data.negocioId).catch((e: unknown) => console.error("Falla al borrar fotos:", datos.data.negocioId, e instanceof Error ? e.message : ""));
    return { cuentas: eliminadas };
  });
}

async function leerAccesos(actor: string, negocioId: string): Promise<AccesosSucursal[]> {
  // La base comprueba que sea superadmin antes de devolver algo.
  const sucursales = await administracion.leerAccesos(actor, negocioId);
  const secreto = entorno.SUPABASE_SECRET_KEY;
  const lectores = crearDispositivosSupabase(clienteServidor);
  return Promise.all(sucursales.map(async ({ codigos, ...s }) => {
    const credencial = s.conCelular ? await credencialVigente(secreto, lectores, s.id) : null;
    return {
      ...s,
      conexion: credencial ? await conexion(credencial) : null,
      codigos: await Promise.all(codigos.map(async (c) => ({ ...(await mostrarCodigoVendedor(c)), vinculado: c.vinculado }))),
    };
  }));
}

export async function verAccesos(negocioId: string) {
  if (!z.uuid().safeParse(negocioId).success) return { error: "Negocio inválido." };
  return accionProtegida(async (actor) => ({ sucursales: await leerAccesos(actor, negocioId) }));
}

export async function crearCodigoNegocio(negocioId: string, sucursalId: string, nombre: string) {
  const datos = z.object({ negocioId: z.uuid(), sucursalId: z.uuid(), nombre: z.string().trim().min(1).max(80) })
    .safeParse({ negocioId, sucursalId, nombre });
  if (!datos.success) return { error: "Revisa el nombre del vendedor." };
  return accionProtegida(async (actor) => {
    const propias = await administracion.leerAccesos(actor, datos.data.negocioId);
    if (!propias.some((s) => s.id === datos.data.sucursalId)) return { error: "Esa sucursal no es de este negocio." };
    await crearGenerarCodigoCaja(entorno.SUPABASE_SECRET_KEY, crearVinculacionSupabase(clienteServidor))(datos.data);
    return { sucursales: await leerAccesos(actor, datos.data.negocioId) };
  });
}

export async function desbloquear(id: string) {
  if (!z.uuid().safeParse(id).success) return { error: "Bloqueo inválido." };
  return accionProtegida(async (actor) => {
    await administracion.desbloquear(actor, id);
    return null;
  });
}
