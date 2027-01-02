import { expect, it } from "vitest";
import { esFallo, intentar } from "./intentar";

it("entrega la respuesta tal cual, también un error explicado", async () => {
  expect(await intentar(async () => null, "x")).toBeNull();
  expect(await intentar(async () => ({ error: "Nombre repetido" }), "x")).toEqual({ error: "Nombre repetido" });
});

it("si se corta la conexión, da el mensaje indicado", async () => {
  const r = await intentar(() => Promise.reject(new Error("red")), "Intenta otra vez.");
  expect(esFallo(r) && r.error).toBe("Intenta otra vez.");
  expect([null, undefined, "error", { cuentas: 1 }].some(esFallo)).toBe(false);
});
