import { describe, expect, it } from "vitest";
import { esReciente, filtrarPagos, filtrarPorEstado, totalPorHora } from "./resumen";

describe("totalPorHora", () => {
  it("agrupa en hora de Lima y rellena las horas sin pagos", () => {
    expect(totalPorHora([
      { montoCentimos: 100, recibidoEn: "2026-12-27T15:05:00Z" },
      { montoCentimos: 250, recibidoEn: "2026-12-27T13:59:59Z" },
      { montoCentimos: 50, recibidoEn: "2026-12-27T13:00:00Z" },
    ])).toEqual([{ hora: 8, centimos: 300 }, { hora: 9, centimos: 0 }, { hora: 10, centimos: 100 }]);
  });
  it("no confunde la noche de Lima con el día siguiente", () => {
    expect(totalPorHora([{ montoCentimos: 100, recibidoEn: "2026-12-28T04:30:00Z" }])).toEqual([{ hora: 23, centimos: 100 }]);
  });
  it("sin pagos no hay barras", () => expect(totalPorHora([])).toEqual([]));
});

describe("filtrarPagos", () => {
  const pagos = [{ pagador: "María Hua*", codigo: "007" }, { pagador: "Luis Tor*", codigo: null }];
  it("encuentra sin tildes ni mayúsculas, o por código", () => {
    expect(filtrarPagos(pagos, " maria ")).toEqual([pagos[0]]);
    expect(filtrarPagos(pagos, "007")).toEqual([pagos[0]]);
    expect(filtrarPagos(pagos, "")).toHaveLength(2);
  });
});

it("separa los pagos sin atender de los atendidos", () => {
  const pagos = [{ id: 1, atendido: true }, { id: 2, atendido: false }];
  const ids = (estado: Parameters<typeof filtrarPorEstado>[1]) => filtrarPorEstado(pagos, estado).map((p) => p.id);
  expect([ids("todos"), ids("sin_atender"), ids("atendidos")]).toEqual([[1, 2], [2], [1]]);
});

it("resalta un pago solo durante su primer minuto", () => {
  expect(esReciente("2027-01-02T10:00:00Z", "2027-01-02T10:00:59Z")).toBe(true);
  expect(esReciente("2027-01-02T10:00:00Z", "2027-01-02T10:01:00Z")).toBe(false);
});
