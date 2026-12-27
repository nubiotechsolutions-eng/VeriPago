import { expect, test } from "vitest";
import { pagosNuevos, type PagoReciente } from "./pagos-nuevos";

const AHORA = "2026-12-27T15:00:00.000Z";
const pago = (id: string, segundosAntes: number): PagoReciente => ({
  id, pagador: "Ana", montoCentimos: 100, codigo: null, sucursal: "Centro",
  recibidoEn: new Date(Date.parse(AHORA) - segundosAntes * 1000).toISOString(),
});

test("anuncia solo los que no estaban", () => {
  const viejo = pago("a", 50);
  expect(pagosNuevos([viejo], [pago("c", 1), pago("b", 2), viejo], AHORA).map((p) => p.id)).toEqual(["c", "b"]);
  expect(pagosNuevos([viejo], [viejo], AHORA)).toEqual([]);
});

test("anuncia el primer pago del negocio", () => {
  expect(pagosNuevos([], [pago("a", 1)], AHORA)).toHaveLength(1);
});

test("no anuncia uno antiguo que recién aparece", () => {
  expect(pagosNuevos([], [pago("a", 600)], AHORA)).toEqual([]);
});
