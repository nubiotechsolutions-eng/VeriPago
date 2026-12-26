import { describe, expect, it } from "vitest";
import { politicaContenido } from "./politica-contenido";

const base = {
  nonce: "abc",
  urlSupabase: "https://ejemplo.supabase.co/",
  urlApp: "https://ejemplo.pe",
  desarrollo: false,
};

describe("politicaContenido", () => {
  it("en producción no permite código inseguro", () => {
    const politica = politicaContenido(base);
    expect(politica).not.toContain("unsafe");
    expect(politica).toContain("'nonce-abc'");
    expect(politica).toContain("frame-ancestors 'none'");
    expect(politica).toContain("upgrade-insecure-requests");
  });

  it("solo permite conectarse a la propia web y a Supabase", () => {
    expect(politicaContenido(base)).toContain(
      "connect-src 'self' https://ejemplo.supabase.co wss://ejemplo.supabase.co;",
    );
  });

  it("no fuerza HTTPS en local", () => {
    expect(politicaContenido({ ...base, urlApp: "http://localhost:3000" })).not.toContain("upgrade");
  });
});
