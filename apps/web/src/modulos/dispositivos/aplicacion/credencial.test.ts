import { expect, it } from "vitest";
import { credencialVigente, resumirCredencial, siguienteCredencial } from "./credencial";

const lectores = (total: number, hashVigente: string | null) => ({ leer: async () => ({ total, hashVigente }) });

it("muestra siempre la misma credencial hasta que se cambia el celular", async () => {
  const primera = await siguienteCredencial("secreto", lectores(0, null), "s1");
  expect(primera.credencial).toMatch(/^[\w-]{43}$/);
  for (let i = 0; i < 2; i++) expect(await credencialVigente("secreto", lectores(1, primera.hash), "s1")).toBe(primera.credencial);

  const segunda = await siguienteCredencial("secreto", lectores(1, primera.hash), "s1");
  expect(segunda.credencial).not.toBe(primera.credencial);
});

it("cada sucursal y cada secreto dan credenciales distintas", async () => {
  const de = async (secreto: string, sucursal: string) => (await siguienteCredencial(secreto, lectores(0, null), sucursal)).credencial;
  expect(new Set([await de("a", "s1"), await de("a", "s2"), await de("b", "s1")]).size).toBe(3);
});

it("no muestra nada si no hay celular o la credencial es de otro origen", async () => {
  expect(await credencialVigente("secreto", lectores(1, null), "s1")).toBeNull();
  expect(await credencialVigente("secreto", lectores(1, resumirCredencial("al azar")), "s1")).toBeNull();
});
