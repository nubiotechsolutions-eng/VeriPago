import { expect, test, vi } from "vitest";
import type { EquipoAvisos, EstadoAvisos } from "../aplicacion/puertos";
import { crearControlAvisos } from "./control";

function preparar(inicial: EstadoAvisos, respuesta: EstadoAvisos = "activo", registrar = vi.fn(async () => {})) {
  let estado = inicial;
  const equipo: EquipoAvisos = { estado: () => estado, pedir: async () => (estado = respuesta), registrar };
  return { control: crearControlAvisos(equipo), registrar };
}

test("activar avisa a quien escucha y anota el equipo", async () => {
  const { control, registrar } = preparar("por_activar");
  const oyente = vi.fn();
  control.mirar();
  control.escuchar(oyente);
  expect(await control.activar()).toBe(true);
  expect(registrar).toHaveBeenCalledOnce();
  expect(oyente).toHaveBeenCalled();
  expect(control.leer()).toEqual({ estado: "activo", ocupado: false, falla: false });
});

test("si la persona no da el permiso, no anota el equipo", async () => {
  const { control, registrar } = preparar("por_activar", "bloqueado");
  expect(await control.activar()).toBe(false);
  expect(registrar).not.toHaveBeenCalled();
  expect(control.leer().estado).toBe("bloqueado");
});

test("si no se pudo anotar, lo dice y permite repetir", async () => {
  const registrar = vi.fn(async () => {}).mockRejectedValueOnce(new Error("sin conexión"));
  const { control } = preparar("por_activar", "activo", registrar);
  expect(await control.activar()).toBe(false);
  expect(control.leer()).toMatchObject({ ocupado: false, falla: true });
  expect(await control.activar()).toBe(true);
  expect(control.leer().falla).toBe(false);
});

test("cada visita vuelve a anotar solo si ya tiene permiso", async () => {
  const activo = preparar("activo");
  await activo.control.revisar();
  expect(activo.registrar).toHaveBeenCalledOnce();
  const nuevo = preparar("por_activar");
  await nuevo.control.revisar();
  expect(nuevo.registrar).not.toHaveBeenCalled();
});
