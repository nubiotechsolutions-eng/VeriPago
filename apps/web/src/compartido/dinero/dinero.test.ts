import { describe, expect, it } from "vitest";
import { formatearSoles, solesACentimos } from "./dinero";

describe("dinero", () => {
  it.each([
    ["1", 100],
    ["0.1", 10],
    ["0.07", 7],
    ["1.15", 115],
    ["19.99", 1999],
    ["1250.50", 125050],
  ])("convierte %s soles en %i céntimos", (soles, centimos) => {
    expect(solesACentimos(soles)).toBe(centimos);
  });

  it("suma sin errores de redondeo", () => {
    expect(solesACentimos("0.1") + solesACentimos("0.2")).toBe(solesACentimos("0.3"));
  });

  it.each(["", " ", "-1", "1.234", "1,250.50", "abc", "1e3", "99999999999999999"])(
    "rechaza el monto %j",
    (texto) => {
      expect(() => solesACentimos(texto)).toThrow();
    },
  );

  it.each([
    [0, "S/ 0.00"],
    [7, "S/ 0.07"],
    [100, "S/ 1.00"],
    [125050, "S/ 1,250.50"],
    [123456789, "S/ 1,234,567.89"],
    [-550, "-S/ 5.50"],
  ])("muestra %i céntimos como %s", (centimos, texto) => {
    expect(formatearSoles(centimos)).toBe(texto);
  });

  it("rechaza céntimos con decimales", () => {
    expect(() => formatearSoles(1.5)).toThrow();
  });
});
