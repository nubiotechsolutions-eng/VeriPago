import { describe, expect, it } from "vitest";
import { aCsv, escribirFiltros, leerFiltros } from "./historial";

const HOY = "2026-12-27";
describe("filtros", () => {
  it("descarta valores inválidos", () => {
    expect(leerFiltros({ sucursal: "x' or 1=1", estado: "borrado", pagina: "-3", buscar: ["a"] }, HOY))
      .toEqual({ desde: "2026-12-21", hasta: HOY, sucursal: "", estado: "", buscar: "", pagina: 1 });
  });
  it("van y vuelven por la dirección", () => {
    const f = leerFiltros({ desde: HOY, hasta: HOY, estado: "recibido", buscar: "José & Ana", pagina: "2" }, HOY);
    expect(leerFiltros(Object.fromEntries(new URLSearchParams(escribirFiltros(f))), HOY)).toEqual(f);
    expect(escribirFiltros(f, 1)).not.toContain("pagina");
  });
});

it("el CSV conserva ceros y comillas, y neutraliza fórmulas", () => {
  const csv = aCsv([{ id: "1", sucursal: 'Local "A"', pagador: "=HYPERLINK(1)", montoCentimos: 1050, codigo: "007", recibidoEn: "2026-12-27T04:30:00Z", atendido: false, atendidoPor: null }]);
  expect(csv.startsWith("\uFEFFFecha,")).toBe(true);
  expect(csv).toContain('"26/12/2026"');
  expect(csv).toContain('"Local ""A""","\'=HYPERLINK(1)","=""007""",10.50,Sin atender,""');
});
