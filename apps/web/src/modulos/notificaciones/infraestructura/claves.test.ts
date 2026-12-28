import { describe, expect, it } from "vitest";
import { derivarClaves } from "./claves";

describe("claves de notificación", () => {
  it("son siempre las mismas para la misma clave secreta", () => {
    const claves = derivarClaves("secreta-ficticia");
    expect(derivarClaves("secreta-ficticia")).toEqual(claves);
    expect(derivarClaves("otra").publica).not.toBe(claves.publica);
    expect(Buffer.from(claves.publica, "base64url")).toHaveLength(65);
    expect(Buffer.from(claves.privada, "base64url")).toHaveLength(32);
  });
});
