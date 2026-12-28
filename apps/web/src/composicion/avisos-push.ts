import { after } from "next/server";
import type { PagoAvisado } from "../modulos/notificaciones";
import { derivarClaves } from "../modulos/notificaciones/infraestructura/claves";
import { crearEnvioPush } from "../modulos/notificaciones/infraestructura/envio-push";
import { clienteServidor, entorno } from "./servidor";

const claves = derivarClaves(entorno.SUPABASE_SECRET_KEY);
export const clavePublicaPush = claves.publica;

// Apple exige un contacto https; en la base local no se envía a nadie real.
const contacto = entorno.NEXT_PUBLIC_APP_URL.startsWith("https://") ? entorno.NEXT_PUBLIC_APP_URL : "https://localhost";
const envio = crearEnvioPush(clienteServidor, claves, contacto);

/** Después de responder: una falla al notificar nunca afecta al pago, que ya está guardado. */
export function avisarPago(dispositivoId: string, pago: PagoAvisado) {
  const tarea = () => envio.avisarPago(dispositivoId, pago)
    .catch((e: unknown) => console.error("Falla al notificar:", e instanceof Error ? e.message : "desconocida"));
  try {
    after(tarea);
  } catch {
    // Fuera de Next.js, como en las pruebas de integración.
    void tarea();
  }
}
