/** Lo que se dice al confirmar: "Pago confirmado. 1 sol con 50 céntimos". */
export function textoVoz(montoCentimos: number): string {
  const soles = Math.floor(montoCentimos / 100), centimos = montoCentimos % 100;
  const partes = [
    soles > 0 && `${soles} ${soles === 1 ? "sol" : "soles"}`,
    centimos > 0 && `${centimos} ${centimos === 1 ? "céntimo" : "céntimos"}`,
  ].filter(Boolean);
  return `Pago confirmado. ${partes.join(" con ")}`;
}
