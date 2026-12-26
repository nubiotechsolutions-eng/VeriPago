/** Convierte "10.5" en 1050 sin pasar por decimales flotantes. */
export function solesACentimos(soles: string): number {
  const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(soles);
  if (!partes) throw new Error("Monto inválido");
  const centimos = Number(partes[1] + (partes[2] ?? "").padEnd(2, "0"));
  exigirCentimos(centimos);
  return centimos;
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
