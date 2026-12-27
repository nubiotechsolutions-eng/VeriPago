"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { bloqueos, claveDe } from "./limites";
import { crearDispositivosSupabase } from "../modulos/dispositivos/infraestructura/dispositivos-supabase";
import { clienteServidor } from "./servidor";

const esquema = z.string().trim().toLowerCase().min(1).max(200);

// La clave une conexión y correo: un extraño no puede bloquear al dueño desde otro lugar.
async function claveIngreso(correo: string) {
  const datos = esquema.safeParse(correo);
  if (!datos.success) return null;
  const ip = (await headers()).get("x-real-ip") ?? "desconocida";
  if (!(await crearDispositivosSupabase(clienteServidor).permitir(claveDe("ingresos", ip), 60, 60))) return null;
  return { clave: claveDe("ingreso", ip, datos.data), correo: datos.data };
}

/** Segundos que faltan para poder intentar, o 0. */
export async function esperaIngreso(correo: string): Promise<number> {
  const datos = await claveIngreso(correo);
  return datos ? bloqueos.segundos(datos.clave) : 60;
}

export async function anotarIngresoFallido(correo: string): Promise<number> {
  const datos = await claveIngreso(correo);
  return datos ? bloqueos.anotarFallo(datos.clave, "ingreso", datos.correo) : 60;
}
