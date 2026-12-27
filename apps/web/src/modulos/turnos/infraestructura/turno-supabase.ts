import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import type { FuenteTurno } from "../aplicacion/puertos";

const ESPERA = 8000;
const cierre = z.object({
  vendedor: z.string(), cerradoEn: z.string(), fondoCentimos: z.int(), ventasCentimos: z.int(), digitalesCentimos: z.int(),
  esperadoCentimos: z.int(), contadoCentimos: z.int().nullable(), diferenciaCentimos: z.int().nullable(), observacion: z.string().nullable(),
});
const estado = z.object({
  vendedores: z.array(z.object({ id: z.string(), nombre: z.string() })),
  turno: z.object({
    id: z.string(), vendedor: z.string(), abiertoEn: z.string(), fondoCentimos: z.int(),
    ventasCentimos: z.int(), digitalesCentimos: z.int(), digitales: z.int(),
    movimientos: z.array(z.object({
      id: z.string(), tipo: z.enum(["venta", "ingreso", "gasto", "retiro"]), montoCentimos: z.int(),
      motivo: z.string().nullable(), creadoEn: z.string(), anulado: z.boolean(),
    })),
  }).nullable(),
  ultimo: cierre.nullable(),
});
const conteo = z.object({ cerrado: z.boolean(), esperadoCentimos: z.int(), contadoCentimos: z.int(), diferenciaCentimos: z.int() });

export function crearTurnoSupabase(obtener: () => SupabaseClient<Database>): FuenteTurno {
  const espera = () => AbortSignal.timeout(ESPERA);
  const exigir = <T>({ data, error }: { data: T; error: { code: string } | null }): T => {
    if (error) throw new Error(`Falla del turno (${error.code})`);
    return data;
  };
  return {
    leer: async () => estado.nullable().parse(exigir(await obtener().rpc("leer_turno").abortSignal(espera()))),
    async abrir(vendedorId, fondo) {
      exigir(await obtener().rpc("abrir_turno", { p_vendedor_id: vendedorId as string, p_fondo: fondo }).abortSignal(espera()));
    },
    async registrar(m) {
      exigir(await obtener().rpc("registrar_movimiento", { p_id: m.id, p_tipo: m.tipo, p_monto: m.montoCentimos, p_motivo: m.motivo }).abortSignal(espera()));
    },
    async anular(id) {
      exigir(await obtener().rpc("anular_movimiento", { p_id: id }).abortSignal(espera()));
    },
    cerrar: async (id, contado, observacion) =>
      conteo.parse(exigir(await obtener().rpc("cerrar_turno", { p_turno_id: id, p_contado: contado, p_observacion: observacion }).abortSignal(espera()))),
  };
}
