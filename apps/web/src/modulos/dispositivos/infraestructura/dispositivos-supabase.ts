import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import type { LectoresSucursal } from "../aplicacion/credencial";
import type { LimitadorSolicitudes, RepositorioDispositivos } from "../aplicacion/puertos";

function exigir<T>({ data, error }: { data: T; error: { code: string } | null }): T {
  if (error) throw new Error(`Falla al consultar dispositivos (${error.code})`);
  return data;
}

export function crearDispositivosSupabase(
  cliente: SupabaseClient<Database>,
): RepositorioDispositivos & LimitadorSolicitudes & LectoresSucursal {
  return {
    async leer(sucursalId) {
      const consulta = () => cliente.from("dispositivos").select("credencial_hash", { count: "exact" }).eq("sucursal_id", sucursalId);
      const [todos, vigente] = await Promise.all([consulta().limit(1), consulta().is("revocado_en", null).maybeSingle()]);
      exigir(todos);
      return { total: todos.count ?? 0, hashVigente: exigir(vigente)?.credencial_hash.replace("\\x", "") ?? null };
    },
    async buscarVigente(hash) {
      const fila = exigir(
        await cliente
          .from("dispositivos")
          .select("id")
          .eq("credencial_hash", `\\x${hash}`)
          .is("revocado_en", null)
          .maybeSingle(),
      );
      return fila?.id ?? null;
    },
    async registrarSenal(dispositivoId, senal) {
      return Boolean(
        exigir(
          await cliente.rpc("registrar_senal", {
            p_dispositivo_id: dispositivoId,
            p_version_app: senal.versionApp,
            p_bateria: senal.bateria,
            p_permiso_notificaciones: senal.permisoNotificaciones,
          }),
        ),
      );
    },
    async permitir(clave, limite, ventanaSegundos) {
      return Boolean(
        exigir(
          await cliente.rpc("consumir_solicitud", {
            p_clave: clave,
            p_limite: limite,
            p_ventana_segundos: ventanaSegundos,
          }),
        ),
      );
    },
  };
}
