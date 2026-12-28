import { estadoLector } from "../../../compartido/lector/senal";

export type PagoCaja = {
  id: string;
  pagador: string;
  montoCentimos: number;
  codigo: string | null;
  recibidoEn: string;
  atendidoPor: string | null;
};

export type DatosCaja = {
  ahora: string;
  sucursalId: string;
  negocio: string;
  sucursal: string;
  /** Para avisar si la foto muestra a otra persona. Nulo: no se compara. */
  nombreYape: string | null;
  lector: { ultimaSenalEn: string | null } | null;
  /** Cuándo llegó el último pago de la sucursal, sin decir cuál. */
  ultimoPagoEn: string | null;
  /** Solo los que confirmó esta caja. */
  pagos: PagoCaja[];
};

const RECIENTE = 60_000;

/** Al abrir no avisa, y tras un corte tampoco de lo que llegó hace rato. */
export function llegoPago(antes: DatosCaja | null, ahora: DatosCaja | null): boolean {
  if (!antes || !ahora?.ultimoPagoEn || antes.sucursalId !== ahora.sucursalId) return false;
  const llegada = Date.parse(ahora.ultimoPagoEn);
  return llegada > Date.parse(antes.ultimoPagoEn ?? "1970-01-01T00:00:00Z") && Date.parse(ahora.ahora) - llegada < RECIENTE;
}

export type EstadoConexion = { nivel: "bien" | "mal" | "gris"; texto: string };

export function estadoConexion(datos: DatosCaja | null, enLinea: boolean): EstadoConexion {
  if (!enLinea) {
    return { nivel: "mal", texto: "Esta pantalla no tiene conexión. Verifica con el dueño cada pago." };
  }
  if (!datos) return { nivel: "gris", texto: "Conectando…" };
  if (!datos.lector) return { nivel: "gris", texto: "El celular del dueño todavía no está vinculado." };

  const { ultimaSenalEn } = datos.lector;
  if (!ultimaSenalEn) return { nivel: "gris", texto: "Aún no hay señal del celular del dueño." };

  const { nivel, minutos } = estadoLector(datos.lector, datos.ahora);
  return nivel === "mal"
    ? { nivel: "mal", texto: `Sin señal del celular del dueño hace ${minutos} min. Verifica con él cada pago.` }
    : { nivel: "bien", texto: "Conectado al celular del dueño" };
}
