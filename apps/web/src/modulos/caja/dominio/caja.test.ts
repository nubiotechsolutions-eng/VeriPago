import { describe, expect, it } from "vitest";
import { avisoIlegible, esReciente, estadoConexion, llegoConRetraso, ordenar, textoVoz, type DatosCaja, type PagoCaja } from "./caja";

const ahora = "2026-12-26T17:00:00Z";
const hace = (segundos: number) => new Date(Date.parse(ahora) - segundos * 1000).toISOString();
const pago = (c: Partial<PagoCaja> = {}): PagoCaja => ({
  id: "1", pagador: "Persona Eje*", montoCentimos: 100, codigo: "007", estado: "recibido",
  notificadoEn: null, recibidoEn: ahora, atendidoPor: null, ...c,
});
const datos = (lector: DatosCaja["lector"]): DatosCaja => ({
  ahora, sucursalId: "s", negocio: "N", sucursal: "S", lector, pagos: [],
});
const senal = (segundos: number | null) =>
  datos({ ultimaSenalEn: segundos === null ? null : hace(segundos), noReconocidoEn: null });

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

it("marca el retraso solo si supera 2 minutos y se conoce la hora", () => {
  expect(llegoConRetraso(pago({ notificadoEn: hace(120) }))).toBe(false);
  expect(llegoConRetraso(pago({ notificadoEn: hace(121) }))).toBe(true);
  expect(llegoConRetraso(pago())).toBe(false);
});

it("resalta un pago sin atender durante un minuto", () => {
  expect(esReciente(pago({ recibidoEn: hace(59) }), ahora)).toBe(true);
  expect(esReciente(pago({ recibidoEn: hace(60) }), ahora)).toBe(false);
  expect(esReciente(pago({ estado: "atendido" }), ahora)).toBe(false);
});

it("avisa de lo ilegible hasta descartarlo o que pasen 30 minutos", () => {
  const con = (s: number) => datos({ ultimaSenalEn: ahora, noReconocidoEn: hace(s) });
  expect(avisoIlegible(con(60), null)).toBe(hace(60));
  expect(avisoIlegible(con(60), hace(60))).toBeNull();
  expect(avisoIlegible(con(60), hace(500))).toBe(hace(60));
  expect(avisoIlegible(con(1800), null)).toBeNull();
});

it("pone primero lo que falta atender, sin cambiar la lista original", () => {
  const lista = [pago({ id: "a", estado: "atendido" }), pago({ id: "b", recibidoEn: hace(50) }), pago({ id: "c", recibidoEn: hace(5) })];
  expect(ordenar(lista).map((p) => p.id)).toEqual(["c", "b", "a"]);
  expect(lista[0]!.id).toBe("a");
});

it.each([
  [100, "1 sol,"], [2500, "25 soles,"], [1050, "10 soles con 50 céntimos,"], [1, "1 céntimo,"],
])("dice %i céntimos como «%s»", (montoCentimos, texto) => {
  expect(textoVoz(pago({ montoCentimos }))).toBe(`Aviso de pago recibido. ${texto} de Persona Eje`);
});
