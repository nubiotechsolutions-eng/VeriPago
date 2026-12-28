import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../compartido/base-de-datos/tipos";

const DEPOSITO = "comprobantes";
export const DIAS_FOTO = 90;
const MINUTOS_PARA_SUBIR = 15;
const POR_TANDA = 100;

const ruta = (p: { id: string; negocio_id: string }) => `${p.negocio_id}/${p.id}.jpg`;
const haceDias = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();

/** Recibe el cliente del servidor: el depósito es privado y nadie más entra. */
export function crearFotosSupabase(cliente: SupabaseClient<Database>) {
  const exigir = ({ error }: { error: { message: string } | null }, que: string) => {
    if (error) throw new Error(`No se pudo ${que} (${error.message})`);
  };
  return {
    /** Solo quien confirmó el pago, una vez y al momento. Falso si no le corresponde. */
    async guardar(usuarioId: string, intento: string, foto: ArrayBuffer): Promise<boolean> {
      const caja = await cliente.from("terminales").select("id").eq("auth_user_id", usuarioId).is("revocado_en", null).maybeSingle();
      exigir(caja, "leer el vendedor");
      if (!caja.data) return false;
      const pago = await cliente.from("pagos").select("id, negocio_id").eq("validacion_id", intento).eq("atendido_por", caja.data.id)
        .is("foto_en", null).gte("atendido_en", new Date(Date.now() - MINUTOS_PARA_SUBIR * 60_000).toISOString()).maybeSingle();
      exigir(pago, "leer el pago");
      if (!pago.data) return false;
      // Si se subió pero no se anotó, repetir la reemplaza.
      exigir(await cliente.storage.from(DEPOSITO).upload(ruta(pago.data), foto, { contentType: "image/jpeg", upsert: true }), "guardar la foto");
      exigir(await cliente.from("pagos").update({ foto_en: new Date().toISOString() }).eq("id", pago.data.id), "anotar la foto");
      return true;
    },

    /** `propio` usa la sesión de la persona: RLS decide si puede ver ese pago. */
    async leer(propio: SupabaseClient<Database>, pagoId: string): Promise<Blob | null> {
      const pago = await propio.from("pagos").select("id, negocio_id").eq("id", pagoId).gt("foto_en", haceDias(DIAS_FOTO)).maybeSingle();
      if (pago.error || !pago.data) return null;
      const { data } = await cliente.storage.from(DEPOSITO).download(ruta(pago.data));
      return data;
    },

    /** Borra las vencidas por tandas: se llama cada vez que se guarda una. */
    async borrarVencidas(): Promise<void> {
      const vencidas = await cliente.from("pagos").select("id, negocio_id").lt("foto_en", haceDias(DIAS_FOTO)).limit(POR_TANDA);
      exigir(vencidas, "leer las fotos vencidas");
      if (!vencidas.data?.length) return;
      exigir(await cliente.storage.from(DEPOSITO).remove(vencidas.data.map(ruta)), "borrar las fotos vencidas");
      exigir(await cliente.from("pagos").update({ foto_en: null }).in("id", vencidas.data.map((p) => p.id)), "anotar las fotos borradas");
    },

    async borrarDeNegocio(negocioId: string): Promise<void> {
      for (;;) {
        const lista = await cliente.storage.from(DEPOSITO).list(negocioId, { limit: POR_TANDA });
        exigir(lista, "leer las fotos del negocio");
        if (!lista.data?.length) return;
        const borradas = await cliente.storage.from(DEPOSITO).remove(lista.data.map((f) => `${negocioId}/${f.name}`));
        exigir(borradas, "borrar las fotos del negocio");
        // Sin avance no se insiste para siempre.
        if (!borradas.data?.length) throw new Error("No se pudo borrar las fotos del negocio");
      }
    },
  };
}
