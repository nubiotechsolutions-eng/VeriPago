const HORA = 3_600_000;

/** Perú usa UTC-5 todo el año, sin horario de verano. */
export function inicioDeHoy(ahora: Date): Date {
  const local = new Date(ahora.getTime() - 5 * HORA);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() + 5 * HORA);
}

const enLima = (fecha: string) => new Date(Date.parse(fecha) - 5 * HORA);
const dos = (n: number) => String(n).padStart(2, "0");

// Sin Intl: cada navegador usa espacios distintos y el texto no coincidiría con el del servidor.
export function mostrarHora(fecha: string): string {
  const f = enLima(fecha);
  const hora = f.getUTCHours();
  return `${dos(hora % 12 || 12)}:${dos(f.getUTCMinutes())} ${hora < 12 ? "a." : "p."} m.`;
}

export function mostrarDia(fecha: string): string {
  const f = enLima(fecha);
  return `${dos(f.getUTCDate())}/${dos(f.getUTCMonth() + 1)}/${f.getUTCFullYear()}`;
}

/** Un día de Lima escrito como "2026-12-27". */
export const diaDeLima = (fecha: Date) => new Date(fecha.getTime() - 5 * HORA).toISOString().slice(0, 10);
export const inicioDeDia = (dia: string) => new Date(`${dia}T00:00:00-05:00`);
export const sumarDias = (dia: string, dias: number) => diaDeLima(new Date(inicioDeDia(dia).getTime() + dias * 24 * HORA));
