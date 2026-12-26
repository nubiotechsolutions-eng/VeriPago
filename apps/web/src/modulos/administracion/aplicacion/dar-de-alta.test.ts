import { describe, expect, it, vi } from "vitest";
import { crearClaveTemporal, crearDarDeAlta } from "./dar-de-alta";
import { SinPermiso, type Cuentas, type RepositorioAdministracion } from "./puertos";

const preparar = (opciones: { superadmin?: boolean; existente?: string; falla?: boolean } = {}) => {
  const repositorio = {
    esSuperadmin: vi.fn(async () => opciones.superadmin ?? true),
    crearNegocio: vi.fn(async () => {
      if (opciones.falla) throw new Error("falla");
      return "negocio";
    }),
  };
  const cuentas = {
    buscarPorCorreo: vi.fn(async () => opciones.existente ?? null),
    crear: vi.fn(async () => "nuevo"),
    eliminar: vi.fn(async () => {}),
  };
  const alta = crearDarDeAlta(repositorio as unknown as RepositorioAdministracion, cuentas as unknown as Cuentas);
  return { repositorio, cuentas, alta: () => alta("actor", { correo: "a@example.com", nombre: "N", rubro: null, sucursal: "S" }) };
};

describe("alta de un negocio", () => {
  it("crea la cuenta del dueño con una contraseña temporal", async () => {
    const { alta, cuentas, repositorio } = preparar();
    const { claveTemporal } = await alta();
    expect(cuentas.crear).toHaveBeenCalledWith("a@example.com", claveTemporal);
    expect(repositorio.crearNegocio).toHaveBeenCalledWith("actor", expect.objectContaining({ duenoId: "nuevo" }));
  });
  it("si el dueño ya tiene cuenta, no toca su contraseña", async () => {
    const { alta, cuentas } = preparar({ existente: "previo" });
    expect(await alta()).toEqual({ claveTemporal: null });
    expect(cuentas.crear).not.toHaveBeenCalled();
  });
  it("sin permiso no crea ninguna cuenta", async () => {
    const { alta, cuentas } = preparar({ superadmin: false });
    await expect(alta()).rejects.toBeInstanceOf(SinPermiso);
    expect(cuentas.crear).not.toHaveBeenCalled();
  });
  it("si falla el negocio, elimina la cuenta recién creada", async () => {
    const { alta, cuentas } = preparar({ falla: true });
    await expect(alta()).rejects.toThrow("falla");
    expect(cuentas.eliminar).toHaveBeenCalledWith("nuevo");
  });
});

it("la contraseña temporal cumple la política", () => {
  for (let i = 0; i < 200; i++) expect(crearClaveTemporal()).toMatch(/^(?=.*\d)(?=.*[A-Z])[2-9A-Z]{5}(-[2-9A-Z]{5}){2}$/);
});
