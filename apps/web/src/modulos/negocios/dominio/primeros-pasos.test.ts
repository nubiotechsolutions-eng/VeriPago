import { describe, expect, it } from "vitest";
import { primerosPasos } from "./primeros-pasos";

const listos = (s: Parameters<typeof primerosPasos>[0]) => primerosPasos(s).map((p) => p.listo);

describe("primeros pasos", () => {
  it("un local nuevo tiene todo por hacer y no ofrece revisar un celular que no existe", () => {
    const pasos = primerosPasos({ id: "s1", lector: null, sinVendedores: true });
    expect(pasos.map((p) => p.listo)).toEqual([false, false, false]);
    expect(pasos.find((p) => p.id === "senal")!.accion).toBeNull();
    expect(pasos[0]!.accion!.destino).toBe("/panel/sucursales/s1");
  });
  it("marca cada paso con los datos reales", () => {
    expect(listos({ id: "s1", lector: { id: "l", ultimaSenalEn: null }, sinVendedores: true })).toEqual([true, false, false]);
    expect(listos({ id: "s1", lector: { id: "l", ultimaSenalEn: "2027-01-02T10:00:00Z" }, sinVendedores: true })).toEqual([true, true, false]);
  });
  it("desaparece al terminar", () => {
    expect(primerosPasos({ id: "s1", lector: { id: "l", ultimaSenalEn: "2027-01-02T10:00:00Z" }, sinVendedores: false })).toEqual([]);
  });
});
