import { estadoLector } from "../../../compartido/lector/senal";

export type PagoCaja = {
  id: string;
  pagador: string;
  montoCentimos: number;
  codigo: string | null;
  estado: "recibido" | "atendido";
  notificadoEn: string | null;
  recibidoEn: string;
  atendidoPor: string | null;
};

export type DatosCaja = {
  ahora: string;
  sucursalId: string;
  negocio: string;
  sucursal: string;
  lector: { ultimaSenalEn: string | null; noReconocidoEn: string | null } | null;
  pagos: PagoCaja[];
};

export type EstadoConexion = { nivel: "bien" | "mal" | "gris"; texto: string };

const MINUTO = 60_000;
const MINUTOS_RETRASO = 2;
const MINUTOS_AVISO_ILEGIBLE = 30;

const transcurrido = (desde: string, hasta: string) => Date.parse(hasta) - Date.parse(desde);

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

export const llegoConRetraso = (pago: PagoCaja) =>
  pago.notificadoEn !== null && transcurrido(pago.notificadoEn, pago.recibidoEn) > MINUTOS_RETRASO * MINUTO;

export const esReciente = (pago: PagoCaja, ahora: string) =>
  pago.estado === "recibido" && transcurrido(pago.recibidoEn, ahora) < MINUTO;

/** El pago sin atender más nuevo se muestra aparte, en grande. */
export function separarDestacado(pagos: readonly PagoCaja[]): { destacado: PagoCaja | null; resto: PagoCaja[] } {
  const [primero, ...resto] = ordenar(pagos);
  return primero?.estado === "recibido" ? { destacado: primero, resto } : { destacado: null, resto: ordenar(pagos) };
}

/** Hora del último aviso ilegible, si es reciente y no se descartó en pantalla. */
export function avisoIlegible(datos: DatosCaja, descartado: string | null): string | null {
  const hora = datos.lector?.noReconocidoEn ?? null;
  if (!hora || hora === descartado) return null;
  return transcurrido(hora, datos.ahora) < MINUTOS_AVISO_ILEGIBLE * MINUTO ? hora : null;
}

/** Sin atender primero; dentro de cada grupo, lo más nuevo arriba. */
export const ordenar = (pagos: readonly PagoCaja[]) =>
  pagos.toSorted(
    (a, b) =>
      Number(a.estado === "atendido") - Number(b.estado === "atendido") ||
      Date.parse(b.recibidoEn) - Date.parse(a.recibidoEn),
  );

export const totalDelDia = (pagos: readonly PagoCaja[]) => pagos.reduce((suma, p) => suma + p.montoCentimos, 0);

export function textoVoz(pago: PagoCaja): string {
  const soles = Math.floor(pago.montoCentimos / 100);
  const centimos = pago.montoCentimos % 100;
  const partes = [
    soles > 0 && `${soles} ${soles === 1 ? "sol" : "soles"}`,
    centimos > 0 && `${centimos} ${centimos === 1 ? "céntimo" : "céntimos"}`,
  ].filter(Boolean);
  return `Aviso de pago recibido. ${partes.join(" con ")}, de ${pago.pagador.replaceAll("*", "")}`;
}
