import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import { limites } from "../../../compartido/fechas/rango";
import type { FiltrosPagos, Historial } from "../dominio/historial";

const esquema = z.object({
  cantidad: z.int(), totalCentimos: z.int(), sinAtender: z.int(),
  porDia: z.array(z.object({ dia: z.string(), cantidad: z.int(), totalCentimos: z.int() })),
  pagos: z.array(z.object({
    id: z.string(), sucursal: z.string(), pagador: z.string(), montoCentimos: z.int(), codigo: z.string().nullable(),
    recibidoEn: z.string(), atendido: z.boolean(), atendidoPor: z.string().nullable(), conFoto: z.boolean().default(false),
  })),
});

/** Con varios negocios, dos sucursales pueden llamarse igual: usa el nombre completo de la lista. */
export async function nombrarSucursales(cliente: SupabaseClient<Database>, pagos: Historial["pagos"], sucursales: { id: string; nombre: string }[]): Promise<Historial["pagos"]> {
  if (pagos.length === 0 || sucursales.length < 2) return pagos;
  const { data, error } = await cliente.from("pagos").select("id, sucursal_id").in("id", pagos.map((p) => p.id));
  if (error) throw new Error(`No se pudo leer el historial (${error.code})`);
  const deCada = new Map(data.map((p) => [p.id, sucursales.find((s) => s.id === p.sucursal_id)?.nombre]));
  return pagos.map((p) => ({ ...p, sucursal: deCada.get(p.id) ?? p.sucursal }));
}

/** Usa la sesión de la persona: RLS decide qué pagos aparecen. */
export async function buscarPagos(cliente: SupabaseClient<Database>, f: FiltrosPagos, tramo: { limite: number; salto: number }): Promise<Historial> {
  const { desde, hasta } = limites(f);
  const { data, error } = await cliente.rpc("buscar_pagos", {
    p_desde: desde, p_hasta: hasta, p_limite: tramo.limite, p_salto: tramo.salto,
    ...(f.sucursal && { p_sucursal_id: f.sucursal }), ...(f.estado && { p_estado: f.estado }), ...(f.buscar && { p_busqueda: f.buscar }),
  });
  if (error) throw new Error(`No se pudo leer el historial (${error.code})`);
  return esquema.parse(data);
}
