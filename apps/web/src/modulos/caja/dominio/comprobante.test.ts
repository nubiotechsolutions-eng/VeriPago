import { describe, expect, it } from "vitest";
import { leerCodigo, leerCodigoSuelto, leerMontoComprobante, type Palabra } from "./comprobante";

// Textos ficticios, como los devuelve el lector al mirar una foto.
describe("datos de la foto", () => {
  it.each([
    ["completo", "¡Pago enviado!\nS/ 25\n27 dic. 2026 | 06:15 p. m.\nNro. de celular *** 123", 2500],
    ["céntimos", "S/1.50", 150],
    ["miles", "S/ 1,250.00", 125_000],
    ["barra mal leída", "sl 8", 800],
    ["no se sabe si el 1 es la barra", "s125", null],
    ["dos montos distintos", "S/ 25\nS/ 30", null],
    ["el mismo monto dos veces", "S/ 25\nTotal S/ 25.00", 2500],
    ["nada útil", "hola 123", null],
  ])("monto: %s", (_caso, texto, monto) => {
    expect(leerMontoComprobante(texto)).toBe(monto);
  });

  // Medidas de la pantalla real de Yape: ícono pegado al texto y cifras en cuadros, a la derecha.
  const en = (texto: string, x0: number, x1: number, y0 = 786, y1 = 809): Palabra => ({ texto, x0, x1, y0, y1 });
  const SEGURIDAD = en("SEGURIDAD", 175, 284, 790, 804);
  const CELULAR = en("812", 629, 674, 952, 972);
  const cifras = (a: string, b: string, c: string) => [en(a, 532, 549), en(b, 589, 599), en(c, 644, 659)];
  it.each([
    ["el ícono se lee como letra", [en("Y", 301, 334), ...cifras("4", "0", "7")], "407"],
    ["el ícono se lee como número", [en("6", 301, 334), ...cifras("4", "0", "7")], "407"],
    ["el ícono es número y falta una cifra", [en("6", 301, 334), ...cifras("4", "0", "7").slice(0, 2)], null],
    ["sin ícono, cifras juntas", [en("407", 540, 660)], "407"],
    ["código pegado al texto", [en("407", 300, 360)], "407"],
    ["cuatro cifras", [en("4075", 540, 660)], null],
    ["una cifra leída como letra", cifras("4", "O", "7"), null],
    ["solo el ícono", [en("i", 301, 334)], null],
  ])("código: %s", (_caso, palabras, codigo) => {
    expect(leerCodigo([CELULAR, ...palabras, SEGURIDAD])).toBe(codigo);
  });

  it("sin la palabra seguridad no hay código", () => {
    expect(leerCodigo([CELULAR])).toBeNull();
  });

  it("de cerca exige exactamente tres dígitos", () => {
    expect(leerCodigoSuelto("0 0 7")).toBe("007");
    expect(leerCodigoSuelto("5 830")).toBeNull();
    expect(leerCodigoSuelto("80")).toBeNull();
  });
});
