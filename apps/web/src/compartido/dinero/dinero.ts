/** Convierte "10.5" en 1050 sin pasar por decimales flotantes. */
export function solesACentimos(soles: string): number {
  const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(soles);
  if (!partes) throw new Error("Monto inválido");
  const centimos = Number(partes[1] + (partes[2] ?? "").padEnd(2, "0"));
  exigirCentimos(centimos);
  return centimos;
}

const MAXIMO = 99_999_999;

/** Lee lo que escribe una persona: "10", "10.5", "10,50" o "1,250.00". Nulo si no es un monto. */
export function leerSoles(texto: string): number | null {
  const limpio = texto.trim();
  const conMiles = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(limpio);
  const normal = conMiles ? limpio.replaceAll(",", "") : limpio.replace(",", ".");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(normal)) return null;
  const centimos = solesACentimos(normal);
  return centimos <= MAXIMO ? centimos : null;
}

export function formatearSoles(centimos: number): string {
  exigirCentimos(centimos);
  const signo = centimos < 0 ? "-" : "";
  const digitos = String(Math.abs(centimos)).padStart(3, "0");
  const enteros = digitos.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, ",");
  return `${signo}S/ ${enteros}.${digitos.slice(-2)}`;
}

function exigirCentimos(valor: number): void {
  if (!Number.isSafeInteger(valor)) {
    throw new Error("El dinero debe ser un número entero de céntimos");
  }
}
