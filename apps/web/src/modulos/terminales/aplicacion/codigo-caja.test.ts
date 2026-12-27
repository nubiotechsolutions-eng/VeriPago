import { expect, it } from "vitest";
import { leerCodigo } from "../../../compartido/vinculacion/codigo";
import { calcularCodigo, recuperarCodigo, resumirCodigo } from "./codigo-caja";

it("el mismo código se puede volver a ver, y es válido para escribirlo", () => {
  const codigo = calcularCodigo("secreto", "id-1");
  expect(leerCodigo(codigo)).toBe(codigo);
  expect(recuperarCodigo("secreto", { id: "id-1", hash: resumirCodigo(codigo) })).toBe(codigo);
});

it("cambia con cada identificador y con cada secreto", () => {
  expect(new Set([calcularCodigo("a", "1"), calcularCodigo("a", "2"), calcularCodigo("b", "1")]).size).toBe(3);
});

it("no inventa un código si se creó de otra forma", () => {
  expect(recuperarCodigo("secreto", { id: "id-1", hash: resumirCodigo("ABCDEFGHJK") })).toBeNull();
});
