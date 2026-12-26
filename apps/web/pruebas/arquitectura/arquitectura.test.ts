import { readdirSync } from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

const EJEMPLOS = path.join(import.meta.dirname, "ejemplos");
const archivos = readdirSync(EJEMPLOS, { recursive: true, encoding: "utf8" })
  .filter((ruta) => ruta.endsWith(".ts"))
  .map((ruta) => ruta.replaceAll("\\", "/"));
const malos = archivos.filter((ruta) => path.basename(ruta).startsWith("mal-"));
const buenos = archivos.filter((ruta) => !malos.includes(ruta));
const reglas = new Map<string, (string | null)[]>();

describe("reglas de arquitectura", () => {
  beforeAll(async () => {
    const resultados = await new ESLint({ ignore: false }).lintFiles(
      archivos.map((ruta) => `pruebas/arquitectura/ejemplos/${ruta}`),
    );
    for (const r of resultados) {
      const ruta = path.relative(EJEMPLOS, r.filePath).replaceAll("\\", "/");
      reglas.set(ruta, r.messages.map((m) => m.ruleId));
    }
  }, 60_000);

  it.each(buenos)("acepta %s", (ruta) => {
    expect(reglas.get(ruta)).toEqual([]);
  });

  it.each(malos)("rechaza %s", (ruta) => {
    expect(reglas.get(ruta)).toContain("boundaries/dependencies");
  });
});
