import { describe, expect, it } from "vitest";
import { esOtroReceptor, leerReceptor } from "./receptor";

describe("a quién se yapeó", () => {
  const pantalla = (titulo: string, nombre: string) => `9:19 Ma e\n\nFRANCISCO\n\nBOLOGNESI\n\n${titulo}\n\n«S Compartir\n\ns/1\n\n${nombre}\n\nE 27 dic. 2026 | O 09:07 p. ;m\n\nCÓDIGO DE SEGURIDAD (Y\n\n407\n\nDestino\n\nYape`;

  it("lee el nombre solo en la pantalla de quien paga", () => {
    expect(leerReceptor(pantalla("¡Yapeaste!", "Persona Eje*"))).toBe("Persona Eje*");
    expect(leerReceptor(pantalla("¡Te Yapearon!", "Persona Eje*"))).toBeNull();
    expect(leerReceptor(pantalla("¡Yapeaste!", "P3rs0na E;e*"))).toBeNull();
    expect(leerReceptor("hola")).toBeNull();
  });

  it.each([
    ["igual", "Persona Eje*", "Persona Eje*", false],
    ["sin tildes ni mayúsculas", "maria per*", "María Per*", false],
    ["configurado completo", "María Per*", "Maria Pérez Soto", false],
    ["una letra mal leída", "Persana Ejo*", "Persona Eje*", false],
    ["otro nombre", "Carlos Rui*", "Persona Eje*", true],
    ["mismo nombre y otro apellido", "Persona Rui*", "Persona Eje*", true],
    ["sin configurar", "Carlos Rui*", null, false],
    ["no se leyó", null, "Persona Eje*", false],
  ])("%s", (_caso, leido, configurado, otro) => {
    expect(esOtroReceptor(leido, configurado)).toBe(otro);
  });
});
