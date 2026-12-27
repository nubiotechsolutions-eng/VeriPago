import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import { limites, type Rango } from "../../../compartido/fechas/rango";
import type { TipoMovimiento, TurnoPanel, Vendedor } from "../dominio/turno";

type Cliente = SupabaseClient<Database>;
export const MAXIMO_TURNOS = 200;

/** Turnos abiertos en el rango. RLS decide cuáles aparecen. */
export async function leerCierres(cliente: Cliente, rango: Rango, sucursal: string, caja = ""): Promise<TurnoPanel[]> {
  const { desde, hasta } = limites(rango);
  let consulta = cliente.from("turnos").select("*").gte("abierto_en", desde).lt("abierto_en", hasta);
  if (sucursal) consulta = consulta.eq("sucursal_id", sucursal);
  if (caja) consulta = consulta.eq("terminal_id", caja);
  const turnos = await consulta.order("abierto_en", { ascending: false }).limit(MAXIMO_TURNOS);
  if (turnos.error) throw new Error(`No se pudieron leer los cierres (${turnos.error.code})`);
  if (turnos.data.length === 0) return [];

  const unicos = (ids: string[]) => [...new Set(ids)];
  const [sucursales, cajas, movimientos] = await Promise.all([
    cliente.from("sucursales").select("id, nombre").in("id", unicos(turnos.data.map((t) => t.sucursal_id))),
    cliente.from("terminales").select("id, nombre").in("id", unicos(turnos.data.map((t) => t.terminal_id))),
    leerMovimientos(cliente, turnos.data.map((t) => t.id)),
  ]);
  for (const { error } of [sucursales, cajas]) if (error) throw new Error(`No se pudieron leer los cierres (${error.code})`);
  const nombre = (lista: { id: string; nombre: string }[], id: string) => lista.find((x) => x.id === id)?.nombre ?? "—";

  return turnos.data.map((t) => ({
    id: t.id, sucursal: nombre(sucursales.data!, t.sucursal_id), caja: nombre(cajas.data!, t.terminal_id), vendedor: t.vendedor,
    abiertoEn: t.abierto_en, fondoCentimos: t.fondo_centimos, primerConteoCentimos: t.primer_conteo_centimos,
    cierre: t.cerrado_en === null ? null : {
      vendedor: t.vendedor, cerradoEn: t.cerrado_en, fondoCentimos: t.fondo_centimos, ventasCentimos: t.ventas_centimos!,
      digitalesCentimos: t.digitales_centimos!, esperadoCentimos: t.esperado_centimos!, contadoCentimos: t.contado_centimos,
      diferenciaCentimos: t.diferencia_centimos, observacion: t.observacion,
    },
    movimientos: movimientos.filter((m) => m.turno_id === t.id).map((m) => ({
      id: m.id, tipo: m.tipo as TipoMovimiento, montoCentimos: m.monto_centimos, motivo: m.motivo,
      creadoEn: m.creado_en, anulado: m.anulado_en !== null,
    })),
  }));
}

/** Por partes: la API devuelve como máximo 1000 filas, y pocos turnos por dirección. */
async function leerMovimientos(cliente: Cliente, turnos: string[]) {
  const TRAMO = 1000;
  const GRUPO = 50;
  const todos = [];
  for (let i = 0; i < turnos.length; i += GRUPO) {
    for (let desde = 0; ; desde += TRAMO) {
      const { data, error } = await cliente.from("movimientos_efectivo").select("*").in("turno_id", turnos.slice(i, i + GRUPO))
        .order("creado_en", { ascending: false }).order("id").range(desde, desde + TRAMO - 1);
      if (error) throw new Error(`No se pudieron leer los movimientos (${error.code})`);
      todos.push(...data);
      if (data.length < TRAMO) break;
    }
  }
  return todos;
}

export async function leerVendedores(cliente: Cliente, sucursales: string[]): Promise<(Vendedor & { sucursalId: string })[]> {
  if (sucursales.length === 0) return [];
  const { data, error } = await cliente.from("vendedores").select("id, nombre, sucursal_id").in("sucursal_id", sucursales).eq("activo", true).order("nombre");
  if (error) throw new Error(`No se pudo leer el equipo (${error.code})`);
  return data.map((v) => ({ id: v.id, nombre: v.nombre, sucursalId: v.sucursal_id }));
}
