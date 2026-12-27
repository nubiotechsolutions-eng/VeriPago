import { describe, expect, it } from "vitest";
import { mostrarDia, mostrarHora } from "./fechas";
import { atajos, leerRango, limites } from "./rango";

const HOY = "2027-01-01";
describe("leerRango", () => {
  it("sin fechas usa los últimos 7 días", () => expect(leerRango(undefined, "x", HOY)).toEqual({ desde: "2026-12-26", hasta: HOY }));
  it("ordena las fechas invertidas", () => expect(leerRango("2026-12-10", "2026-12-01", HOY)).toEqual({ desde: "2026-12-01", hasta: "2026-12-10" }));
  it("con una sola fecha usa ese día", () => expect(leerRango("2026-12-10", "", HOY)).toEqual({ desde: "2026-12-10", hasta: "2026-12-10" }));
  it("rechaza días que no existen", () => expect(leerRango("2026-02-31", "2026-02-31", HOY).hasta).toBe(HOY));
  it("limita a un año", () => expect(leerRango("2020-01-01", HOY, HOY).desde).toBe("2026-01-01"));
});
it("ayer cruza el año y los límites son medianoche de Lima", () => {
  const ayer = atajos(HOY)[1]!;
  expect(ayer).toMatchObject({ desde: "2026-12-31", hasta: "2026-12-31" });
  expect(limites(ayer)).toEqual({ desde: "2026-12-31T05:00:00.000Z", hasta: "2027-01-01T05:00:00.000Z" });
});

it("muestra fecha y hora de Lima con espacios comunes", () => {
  expect([mostrarHora("2027-01-01T05:00:00Z"), mostrarHora("2026-12-31T17:05:00Z"), mostrarHora("2027-01-01T04:59:59Z")]).toEqual(["12:00 a. m.", "12:05 p. m.", "11:59 p. m."]);
  expect(mostrarDia("2027-01-01T04:59:59Z")).toBe("31/12/2026");
});
