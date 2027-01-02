import { mostrarHora } from "../../../compartido/fechas/fechas";
import type { Validacion } from "./validacion";

/** `bien`: se entrega. `duda`: se consulta. `mal`: no se entrega. */
export type MensajeValidacion = { nivel: "bien" | "duda" | "mal"; titulo: string; texto: string };

export type OtroReceptor = { leido: string; esperado: string } | null;

export function mensajeValidacion(r: Validacion | "sin_conexion" | null, otro: OtroReceptor): MensajeValidacion {
  if (r === null) return { nivel: "duda", titulo: "Buscando el pago…", texto: "Espera un momento." };
  if (r === "sin_conexion") return { nivel: "duda", titulo: "Sin conexión", texto: "No se pudo consultar. Revisa el internet o verifica con el administrador." };
  switch (r.estado) {
    case "confirmado": return { nivel: "bien", titulo: "Pago confirmado", texto: `Llegó a las ${mostrarHora(r.recibidoEn)}, de ${r.pagador}` };
    case "usado": return { nivel: "mal", titulo: "Este pago ya se usó", texto: `No lo aceptes para otra venta. Ya lo confirmó ${r.atendidoPor === "Administrador" ? "el administrador, desde su panel," : r.atendidoPor} a las ${mostrarHora(r.atendidoEn)}` };
    case "antiguo": return { nivel: "duda", titulo: "Es un pago de hace varias horas", texto: `Llegó a las ${mostrarHora(r.recibidoEn)} y nadie lo confirmó. Verifica con el administrador.` };
    case "bloqueado": return { nivel: "mal", titulo: "Demasiados intentos", texto: `Vuelve a probar en ${r.minutos} min o verifica con el administrador.` };
    case "sin_senal": return { nivel: "duda", titulo: "No se puede verificar", texto: "El celular del dueño está sin señal. Consulta con el administrador." };
    case "ilegible": return { nivel: "duda", titulo: "Llegó un aviso que no se pudo leer", texto: "Puede ser este pago. Verifica con el administrador." };
    case "no_llega":
      if (otro) return { nivel: "mal", titulo: "Parece que fue a otra persona", texto: `La foto dice ${otro.leido} y debería decir ${otro.esperado}. Revísalo con el cliente. No entregues el producto aún.` };
      return { nivel: "mal", titulo: "Este pago no existe", texto: "No hay ningún Yape con ese monto y ese código. Revisa los datos. Si están bien, no entregues el producto." };
  }
}

/** Ya tiene respuesta definitiva: no hay nada que corregir ni volver a buscar. */
export const esDefinitivo = (r: Validacion | "sin_conexion" | null) =>
  r !== null && r !== "sin_conexion" && (r.estado === "confirmado" || r.estado === "usado");
