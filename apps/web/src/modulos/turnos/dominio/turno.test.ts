import { expect, it } from "vitest";
import { corrigioConteo, suma, textoDiferencia, totalVendido, type TurnoPanel } from "./turno";

it("explica la diferencia en palabras", () => {
  expect(textoDiferencia(0)).toBe("Cuadra");
  expect(textoDiferencia(-500)).toBe("Faltan S/ 5.00");
  expect(textoDiferencia(120)).toBe("Sobran S/ 1.20");
  expect(textoDiferencia(null)).toBe("Sin conteo");
});
it("lo vendido suma efectivo y digital, no ingresos", () => expect(totalVendido({ ventasCentimos: 100, digitalesCentimos: 250 })).toBe(350));
it("gastos y retiros restan", () => expect((["venta", "ingreso", "gasto", "retiro"] as const).map(suma)).toEqual([true, true, false, false]));
it("detecta un conteo corregido", () => {
  const turno = (primero: number | null, contado: number | null) => ({ primerConteoCentimos: primero, cierre: { contadoCentimos: contado } }) as TurnoPanel;
  expect(corrigioConteo(turno(100, 90))).toBe(true);
  expect(corrigioConteo(turno(100, 100))).toBe(false);
  expect(corrigioConteo(turno(100, null))).toBe(false);
});
