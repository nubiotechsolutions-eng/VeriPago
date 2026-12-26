import { describe, expect, it } from "vitest";
import { validarEntorno } from "./entorno";

const valido = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publica-ficticia",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  SUPABASE_SECRET_KEY: "secreta-ficticia",
};

describe("validarEntorno", () => {
  it("acepta la configuración completa, con Sentry vacío o ausente", () => {
    expect(validarEntorno(valido)).toEqual(valido);
    expect(() => validarEntorno({ ...valido, SENTRY_DSN: "" })).not.toThrow();
  });

  it.each(Object.keys(valido))("rechaza si falta %s o está vacía", (nombre) => {
    expect(() => validarEntorno({ ...valido, [nombre]: undefined })).toThrow(nombre);
    expect(() => validarEntorno({ ...valido, [nombre]: "" })).toThrow(nombre);
  });

  it("rechaza una clave secreta puesta como pública, sin revelarla", () => {
    const clave = ["sb", "secret", "ficticia"].join("_");
    const intento = () =>
      validarEntorno({ ...valido, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: clave });
    expect(intento).toThrow("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
    expect(intento).not.toThrow(clave);
  });
});
