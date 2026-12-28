import type { SupabaseClient } from "@supabase/supabase-js";
import { sendNotification } from "web-push";
import type { Database } from "../../../compartido/base-de-datos/tipos";
import { mensajePago, type PagoAvisado } from "../dominio/mensaje";
import type { ClavesPush } from "./claves";

const ESPERA = 8_000;
/** Un celular apagado más de una hora no recibe avisos viejos al encender. */
const VIGENCIA_SEGUNDOS = 3_600;
const estadoDe = (error: unknown) => (error as { statusCode?: number } | null)?.statusCode;

export function crearEnvioPush(cliente: SupabaseClient<Database>, claves: ClavesPush, contacto: string) {
  const vapidDetails = { subject: contacto, publicKey: claves.publica, privateKey: claves.privada };
  return {
    async avisarPago(dispositivoId: string, pago: PagoAvisado): Promise<void> {
      const { data, error } = await cliente.rpc("destinatarios_push", { p_dispositivo_id: dispositivoId });
      if (error) throw new Error(`No se pudo leer a quién avisar (${error.code})`);
      const envios = await Promise.allSettled(data.map((d) => sendNotification(
        { endpoint: d.destino, keys: { p256dh: d.clave, auth: d.secreto } },
        JSON.stringify(mensajePago(pago, { esVendedor: d.es_vendedor, sucursal: d.sucursal })),
        { vapidDetails, TTL: VIGENCIA_SEGUNDOS, urgency: "high", timeout: ESPERA },
      )));
      const fallidos = envios.flatMap((e, i) => (e.status === "rejected" ? [{ id: data[i]!.id, estado: estadoDe(e.reason) }] : []));
      // 404 y 410: la app se desinstaló o se quitó el permiso.
      const perdidos = fallidos.filter((f) => f.estado === 404 || f.estado === 410).map((f) => f.id);
      if (perdidos.length > 0) await cliente.from("suscripciones_push").delete().in("id", perdidos);
      const otros = fallidos.filter((f) => !perdidos.includes(f.id));
      if (otros.length > 0) console.error("Notificaciones sin entregar:", otros.map((f) => f.estado ?? "sin respuesta").join(", "));
    },
  };
}
