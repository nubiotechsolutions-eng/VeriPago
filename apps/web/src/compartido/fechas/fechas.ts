export const ZONA = "America/Lima";
const HORA = 3_600_000;

/** Perú usa UTC-5 todo el año, sin horario de verano. */
export function inicioDeHoy(ahora: Date): Date {
  const enLima = new Date(ahora.getTime() - 5 * HORA);
  enLima.setUTCHours(0, 0, 0, 0);
  return new Date(enLima.getTime() + 5 * HORA);
}

const formatoHora = new Intl.DateTimeFormat("es-PE", {
  hour: "2-digit", minute: "2-digit", hour12: true, timeZone: ZONA,
});
export const mostrarHora = (fecha: string) => formatoHora.format(new Date(fecha));
