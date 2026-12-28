import { expect, test } from "vitest";
import { elegirLocal, type NegocioPanel } from "./panel";

const negocio = (id: string, sucursales: string[]): NegocioPanel => ({
  id, nombre: id, sucursales: sucursales.map((s) => ({ id: s, negocioId: id, nombre: s, lector: null, nombreYape: null, cajas: [], codigos: [], pagos: [] })),
});
const negocios = [negocio("A", ["a1", "a2"]), negocio("B", ["b1"])];

test("muestra el local recordado, aunque sea de otro negocio", () => {
  const { actual, locales } = elegirLocal(negocios, "b1");
  expect([actual?.negocio.id, actual?.sucursal.id, locales.length]).toEqual(["B", "b1", 3]);
});

test("vuelve al primero si no hay recordado o no es propio", () => {
  expect(elegirLocal(negocios, undefined).actual?.sucursal.id).toBe("a1");
  expect(elegirLocal(negocios, "ajeno").actual?.sucursal.id).toBe("a1");
});

test("no falla sin sucursales", () => {
  expect(elegirLocal([negocio("A", [])], "a1").actual).toBeUndefined();
});
