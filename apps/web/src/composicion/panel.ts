"use server";

import QRCode from "qrcode";
import { z } from "zod";
import { enlaceCaja } from "../compartido/vinculacion/codigo";
import type { CodigoCaja } from "../modulos/negocios";
import { crearDispositivosSupabase } from "../modulos/dispositivos/infraestructura/dispositivos-supabase";
import { negocioDeSucursalPropia } from "../modulos/negocios/infraestructura/panel-supabase";
import { crearGenerarCodigoCaja } from "../modulos/terminales/aplicacion/vincular-caja";
import { crearVinculacionSupabase } from "../modulos/terminales/infraestructura/terminales-supabase";
import { clienteServidor, entorno } from "./servidor";
import { leerSesion } from "./sesion";

const esquema = z.object({ sucursalId: z.uuid(), nombre: z.string().trim().min(1).max(80) });

/** Es una puerta pública: comprueba sesión y propiedad cada vez que se llama. */
export async function crearCodigoCaja(sucursalId: string, nombre: string): Promise<CodigoCaja | { error: string }> {
  const datos = esquema.safeParse({ sucursalId, nombre });
  if (!datos.success) return { error: "Revisa el nombre de la caja." };

  const { cliente, usuarioId } = await leerSesion();
  if (!usuarioId) return { error: "Tu sesión terminó. Ingresa otra vez." };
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
}
