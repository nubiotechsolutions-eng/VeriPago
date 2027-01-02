import { expect, it } from "vitest";
import { esDefinitivo, mensajeValidacion } from "./mensaje-validacion";
import type { Validacion } from "./validacion";

const confirmado = { estado: "confirmado", recibidoEn: "2027-01-02T15:00:00Z", pagador: "Ana P*", montoCentimos: 150 } as Validacion;

it("solo un pago confirmado dice que se puede entregar", () => {
  expect(mensajeValidacion(confirmado, null)).toMatchObject({ nivel: "bien", titulo: "Pago confirmado" });
  for (const r of [null, "sin_conexion", { estado: "sin_senal" }, { estado: "ilegible" }, { estado: "no_llega" }, { estado: "bloqueado", minutos: 3 }]) {
    expect(mensajeValidacion(r as Validacion, null).nivel).not.toBe("bien");
  }
});

it("si la foto muestra otro nombre, explica a quién fue el pago que no llegó", () => {
  const otro = { leido: "Luis", esperado: "María" };
  expect(mensajeValidacion({ estado: "no_llega" } as Validacion, otro).texto).toContain("La foto dice Luis");
  // El nombre nunca cambia un pago que sí llegó.
  expect(mensajeValidacion(confirmado, otro).nivel).toBe("bien");
});

it("un pago que no aparece se puede corregir; uno confirmado o usado, no", () => {
  expect(esDefinitivo(confirmado)).toBe(true);
  expect([null, "sin_conexion" as const, { estado: "no_llega" } as Validacion].map(esDefinitivo)).toEqual([false, false, false]);
});
