import { describe, expect, it } from "vitest";
import { estadoConexion, llegoPago, type DatosCaja } from "./caja";

const ahora = "2026-12-26T17:00:00Z";
const hace = (segundos: number) => new Date(Date.parse(ahora) - segundos * 1000).toISOString();
const datos = (lector: DatosCaja["lector"]): DatosCaja => ({
  ahora, sucursalId: "s", negocio: "N", sucursal: "S", nombreYape: null, ultimoPagoEn: null, lector, pagos: [],
});
const senal = (segundos: number | null) =>
  datos({ ultimaSenalEn: segundos === null ? null : hace(segundos) });

describe("aviso de pago recibido", () => {
  const con = (segundos: number | null) => ({ ...datos(null), ultimoPagoEn: segundos === null ? null : hace(segundos) });
  it.each([
    ["llega uno nuevo", con(300), con(2), true],
    ["el primero", con(null), con(2), true],
    ["nada nuevo", con(300), con(300), false],
    ["al abrir la pantalla", null, con(2), false],
    ["llegó hace rato, durante un corte", con(900), con(300), false],
  ] as const)("%s", (_caso, antes, ahoraDatos, avisa) => expect(llegoPago(antes, ahoraDatos)).toBe(avisa));
});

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
