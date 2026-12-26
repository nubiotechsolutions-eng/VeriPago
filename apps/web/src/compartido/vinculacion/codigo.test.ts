import { describe, expect, it } from "vitest";
import { enlaceCaja, generarCodigo, leerCodigo, mostrarCodigo } from "./codigo";

describe("código de vinculación", () => {
  it("se lee igual desde el enlace, con guion o en minúsculas", () => {
    for (let i = 0; i < 200; i++) {
      const codigo = generarCodigo();
      expect(leerCodigo(codigo)).toBe(codigo);
      expect(leerCodigo(` ${mostrarCodigo(codigo).toLowerCase()} `)).toBe(codigo);
      expect(leerCodigo(enlaceCaja("https://ejemplo.pe/", codigo))).toBe(codigo);
    }
  });
  it.each(["", "ABC", "ABCDEFGHJ1", "https://ejemplo.pe/caja", "ABCDEFGHJKL"])("rechaza %j", (texto) => {
    expect(leerCodigo(texto)).toBeNull();
  });
});
