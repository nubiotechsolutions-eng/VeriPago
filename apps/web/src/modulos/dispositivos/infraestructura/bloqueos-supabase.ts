import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import type { Bloqueos } from "../aplicacion/puertos";

export function crearBloqueosSupabase(cliente: SupabaseClient<Database>): Bloqueos {
  const exigir = ({ data, error }: { data: number | null; error: { code: string } | null }) => {
    if (error) throw new Error(`Falla al consultar bloqueos (${error.code})`);
    return data ?? 0;
  };
  return {
    segundos: async (clave) => exigir(await cliente.rpc("segundos_bloqueo", { p_clave: clave })),
    anotarFallo: async (clave, tipo, correo) =>
      exigir(await cliente.rpc("anotar_fallo", { p_clave: clave, p_tipo: tipo, ...(correo && { p_correo: correo }) })),
  };
}
