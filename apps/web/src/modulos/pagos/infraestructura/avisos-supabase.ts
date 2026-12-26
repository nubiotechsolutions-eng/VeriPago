import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import type { DatosEvento, RepositorioAvisos, ResultadoGuardado } from "../aplicacion/puertos";

// El generador de tipos no marca como opcionales los parámetros que admiten nulo.
const evento = (e: DatosEvento) => ({
  p_dispositivo_id: e.dispositivoId,
  p_evento_id: e.eventoId,
  p_origen: e.origen,
  p_notificado_en: e.notificadoEn as string,
  p_ventana_segundos: e.ventanaDuplicadosSegundos as number,
});

function resultado(r: { data: string | null; error: { code: string } | null }): ResultadoGuardado {
  // Solo el código: el mensaje de la base puede incluir datos del aviso.
  if (r.error) throw new Error(`No se pudo guardar el aviso (${r.error.code})`);
  return r.data as ResultadoGuardado;
}

export function crearAvisosSupabase(cliente: SupabaseClient<Database>): RepositorioAvisos {
  return {
    guardarPago: async (e, pago) =>
      resultado(
        await cliente.rpc("guardar_pago", {
          ...evento(e),
          p_pagador: pago.pagador,
          p_monto_centimos: pago.montoCentimos,
          p_codigo: pago.codigo as string,
        }),
      ),
    guardarNoReconocido: async (e, aviso) =>
      resultado(
        await cliente.rpc("guardar_aviso_no_reconocido", {
          ...evento(e),
          p_titulo: aviso.titulo,
          p_texto: aviso.texto,
        }),
      ),
  };
}
