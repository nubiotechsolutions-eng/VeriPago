import { describe, expect, it } from "vitest";
import { leerCodigoSuelto, leerComprobante } from "./comprobante";

// Textos ficticios, como los devuelve el lector al mirar una foto.
describe("datos de la foto", () => {
  it.each([
    ["completo", "¡Pago enviado!\nS/ 25\n27 dic. 2026 | 06:15 p. m.\nCÓDIGO DE SEGURIDAD\n0 0 7\nNro. de celular *** 123", 2500, "007"],
    ["céntimos", "S/1.50\nCódigo de seguridad 264", 150, "264"],
    ["miles", "S/ 1,250.00\nCODIGO DE SEGURIDAD: | 9 | 1 | 8 |", 125_000, "918"],
    ["barra mal leída", "sl 8\nCÓDIGO DE SEGURIDAD\n1\n\n1\n\n1", 800, "111"],
    ["no se sabe si el 1 es la barra", "s125\nCÓDIGO DE SEGURIDAD 264", null, "264"],
    ["dos montos distintos", "S/ 25\nS/ 30\nCÓDIGO DE SEGURIDAD 264", null, "264"],
    ["el mismo monto dos veces", "S/ 25\nTotal S/ 25.00\nCÓDIGO DE SEGURIDAD 264", 2500, "264"],
    ["código con cuatro cifras", "S/ 25\nCÓDIGO DE SEGURIDAD 2645", 2500, null],
    ["otros números no son el código", "S/ 25\nNro. de operación 01234567", 2500, null],
    ["el celular no es el código", "S/ 25\nCÓDIGO DE SEGURIDAD\nNro. de celular\n*** *** 123", 2500, null],
    ["nada útil", "hola 123", null, null],
  ])("%s", (_caso, texto, montoCentimos, codigo) => {
    expect(leerComprobante(texto)).toEqual({ montoCentimos, codigo });
  });

  it("de cerca exige exactamente tres dígitos", () => {
    expect(leerCodigoSuelto("0 0 7")).toBe("007");
    expect(leerCodigoSuelto("5 830")).toBeNull();
    expect(leerCodigoSuelto("80")).toBeNull();
  });
});
