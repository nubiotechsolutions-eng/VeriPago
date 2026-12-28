import { describe, expect, it } from "vitest";
import { estadoConexion, type DatosCaja } from "./caja";

const ahora = "2026-12-26T17:00:00Z";
const hace = (segundos: number) => new Date(Date.parse(ahora) - segundos * 1000).toISOString();
const datos = (lector: DatosCaja["lector"]): DatosCaja => ({
  ahora, sucursalId: "s", negocio: "N", sucursal: "S", nombreYape: null, lector, pagos: [],
});
const senal = (segundos: number | null) =>
  datos({ ultimaSenalEn: segundos === null ? null : hace(segundos) });

describe("barra de estado", () => {
  it.each([
    ["sin internet, aunque el lector estuviera bien", senal(0), false, "mal"],
    ["cargando", null, true, "gris"],
    ["lector sin vincular", datos(null), true, "gris"],
    ["lector sin primera señal", senal(null), true, "gris"],
    ["señal de hace 12 minutos", senal(12 * 60), true, "bien"],
    ["señal de hace 13 minutos", senal(13 * 60), true, "mal"],
  ] as const)("%s", (_caso, d, enLinea, nivel) => {
    expect(estadoConexion(d, enLinea).nivel).toBe(nivel);
  });
  it("en rojo siempre indica verificar", () => {
    expect(estadoConexion(null, false).texto).toContain("Verifica con el dueño");
    expect(estadoConexion(senal(20 * 60), true).texto).toContain("hace 20 min. Verifica");
  });
});
