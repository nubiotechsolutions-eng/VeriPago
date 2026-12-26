"use server";

import { z } from "zod";
import { crearDarDeAlta, crearRenovarClave } from "../modulos/administracion/aplicacion/dar-de-alta";
import { accionProtegida, administracion, cuentas } from "./administracion";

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
