import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import type { FuenteCaja } from "../aplicacion/puertos";

const ESPERA = 8000;
const fecha = z.iso.datetime({ offset: true });
const esquemaDatos = z.object({
  ahora: fecha,
  sucursalId: z.string(),
  negocio: z.string(),
  sucursal: z.string(),
  ultimoPagoEn: fecha.nullish().transform((v) => v ?? null),
  nombreYape: z.string().nullish().transform((v) => v ?? null),
  lector: z.object({ ultimaSenalEn: fecha.nullable() }).nullable(),
  pagos: z.array(
    z.object({
      id: z.string(),
      pagador: z.string(),
      montoCentimos: z.int(),
      codigo: z.string().nullable(),
      recibidoEn: fecha,
      atendidoPor: z.string().nullable(),
    }),
  ),
});
const esquemaValidacion = z.discriminatedUnion("estado", [
  z.object({ estado: z.literal("confirmado"), pagador: z.string(), montoCentimos: z.int(), recibidoEn: fecha }),
  z.object({ estado: z.literal("usado"), atendidoEn: fecha, atendidoPor: z.string() }),
  z.object({ estado: z.literal("antiguo"), recibidoEn: fecha }),
  z.object({ estado: z.literal("bloqueado"), minutos: z.int() }),
  z.object({ estado: z.enum(["no_llega", "sin_senal", "ilegible"]) }),
]);
const esquemaSesion = z.object({ accessToken: z.string(), refreshToken: z.string() });

/** Recibe una función para no crear el cliente mientras Next.js prepara la página. */
export function crearCajaSupabase(obtener: () => SupabaseClient<Database>): FuenteCaja {
  return {
    async leer() {
      const cliente = obtener();
      const sesion = await cliente.auth.getSession();
      if (sesion.error) throw sesion.error;
      if (!sesion.data.session) return null;

      const { data, error } = await cliente.rpc("leer_caja").abortSignal(AbortSignal.timeout(ESPERA));
      if (error) throw new Error(`No se pudo leer la caja (${error.code})`);
      if (data !== null) return esquemaDatos.parse(data);
      // Sigue vinculada, pero su negocio está desactivado: volverá sola al reactivarlo.
      const desactivados = await cliente.rpc("negocios_desactivados").abortSignal(AbortSignal.timeout(ESPERA));
      return desactivados.data?.length ? "desactivada" : null;
    },

    async validar(intento, { montoCentimos, codigo }) {
      const { data, error } = await obtener()
        .rpc("validar_pago", { p_intento: intento, p_monto_centimos: montoCentimos, p_codigo: codigo })
        .abortSignal(AbortSignal.timeout(ESPERA));
      if (error) throw new Error(`No se pudo validar el pago (${error.code})`);
      return esquemaValidacion.parse(data);
    },

    async guardarFoto(intento, foto) {
      const { data } = await obtener().auth.getSession();
      if (!data.session) return;
      const respuesta = await fetch(`/api/v1/foto?intento=${intento}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "image/jpeg" },
        body: foto,
        signal: AbortSignal.timeout(30_000),
      });
      if (respuesta.status >= 500 || respuesta.status === 429) throw new Error("No se pudo guardar la foto");
    },

    escuchar(sucursalId, alNovedad, alCambiar) {
      const cliente = obtener();
      const canal = cliente
        .channel(`sucursal:${sucursalId}`, { config: { private: true } })
        .on("broadcast", { event: "novedad" }, alNovedad)
        .subscribe((estado) => alCambiar(estado === "SUBSCRIBED"));
      return () => void cliente.removeChannel(canal);
    },

    async vincular(codigo) {
      const respuesta = await fetch("/api/v1/vinculacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo }),
        signal: AbortSignal.timeout(15_000),
      });
      if (respuesta.status === 400) return "codigo_invalido";
      if (respuesta.status === 429) return { bloqueadoMinutos: Math.max(1, Math.ceil(Number(respuesta.headers.get("Retry-After") ?? 60) / 60)) };
      if (!respuesta.ok) throw new Error("No se pudo vincular");

      const { accessToken, refreshToken } = esquemaSesion.parse(await respuesta.json());
      const { error } = await obtener().auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      if (error) throw error;
      // Pide al navegador no borrar la sesión por falta de espacio: se vincula una sola vez.
      void navigator.storage?.persist?.().catch(() => false);
      return "vinculada";
    },

    async desvincular() {
      await obtener().auth.signOut({ scope: "local" });
    },
  };
}
