import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { recibirAviso, recibirMacrodroid, recibirSenal } from "@/composicion/ingesta";
import { borrarNegocio, crearNegocio, solicitud, sql, textoPago, type Escenario } from "./escenario";

let a: Escenario;
let b: Escenario;
beforeAll(async () => {
  [a, b] = await Promise.all([crearNegocio("A"), crearNegocio("B")]);
});
afterAll(async () => {
  await Promise.all([a, b].filter(Boolean).map(borrarNegocio));
});

const aviso = (cambios: object = {}) =>
  JSON.stringify({
    eventoId: randomUUID(),
    origen: "yape",
    titulo: "Confirmación de Pago",
    texto: textoPago("101"),
    notificadoEn: "2026-12-26T12:20:00-05:00",
    versionApp: "1.0.0",
    ...cambios,
  });
const enviar = async (credencial: string | null, cuerpo: string) => {
  const r = await recibirAviso(solicitud(credencial, cuerpo));
  return [r.status, await r.json()] as const;
};
const macro = async (credencial: string, texto: string) => {
  const r = await recibirMacrodroid(solicitud(credencial, `Confirmación de Pago\n${texto}`));
  return ((await r.json()) as { estado: string }).estado;
};
const cuantos = (e: Escenario, codigo: string) =>
  Number(sql(`select count(*) from public.pagos where negocio_id = '${e.negocio}' and codigo = '${codigo}'`)[0]);

describe("POST /api/v1/avisos", () => {
  it("guarda el pago en la sucursal del dispositivo y no repite un reintento", async () => {
    const cuerpo = aviso({ texto: textoPago("007", "25") });
    expect(await enviar(a.credencial, cuerpo)).toEqual([200, { estado: "guardado" }]);
    expect(await enviar(a.credencial, cuerpo)).toEqual([200, { estado: "duplicado" }]);
    expect(sql(`select sucursal_id, pagador, monto_centimos, codigo from public.pagos where negocio_id = '${a.negocio}' and codigo = '007'`))
      .toEqual([`${a.sucursal}|Persona Eje*|2500|007`]);
  });

  it("diez envíos simultáneos del mismo evento guardan un solo pago", async () => {
    const cuerpo = aviso({ texto: textoPago("110") });
    const estados = await Promise.all(Array.from({ length: 10 }, () => enviar(a.credencial, cuerpo)));
    expect(estados.filter(([, r]) => (r as { estado: string }).estado === "guardado")).toHaveLength(1);
    expect(estados.every(([s]) => s === 200)).toBe(true);
    expect(cuantos(a, "110")).toBe(1);
  });

  it("dos pagos iguales con distinto evento son dos pagos", async () => {
    await enviar(a.credencial, aviso({ texto: textoPago("111") }));
    await enviar(a.credencial, aviso({ texto: textoPago("111") }));
    expect(cuantos(a, "111")).toBe(2);
  });

  it("guarda lo no reconocido con 202 y descarta lo ignorado", async () => {
    expect(await enviar(a.credencial, aviso({ texto: "Formato ficticio S/ 1.50" }))).toEqual([202, { estado: "no_reconocido" }]);
    expect(await enviar(a.credencial, aviso({ titulo: "Novedades", texto: "Hola" }))).toEqual([200, { estado: "ignorado" }]);
    expect(sql(`select texto from public.avisos_no_reconocidos where negocio_id = '${a.negocio}'`)).toEqual(["Formato ficticio S/ 1.50"]);
  });

  it.each([
    ["JSON roto", "{"],
    ["evento inválido", aviso({ eventoId: "1" })],
    ["origen desconocido", aviso({ origen: "otro" })],
    ["fecha sin zona", aviso({ notificadoEn: "2026-12-26T12:20:00" })],
    ["cuerpo enorme", aviso({ texto: "x".repeat(9000) })],
  ])("rechaza con 400: %s", async (_caso, cuerpo) => {
    expect((await enviar(a.credencial, cuerpo))[0]).toBe(400);
  });

  it.each([["sin credencial", null], ["formato inválido", "abc"], ["desconocida", "x".repeat(43)]])(
    "rechaza con 401: %s",
    async (_caso, credencial) => {
      expect((await enviar(credencial, aviso()))[0]).toBe(401);
    },
  );
});

describe("MacroDroid", () => {
  it("descarta el repetido de 2 minutos, también si llega a la vez", async () => {
    const estados = await Promise.all(Array.from({ length: 5 }, () => macro(a.credencial, textoPago("120"))));
    expect(estados.sort()).toEqual(["duplicado", "duplicado", "duplicado", "duplicado", "guardado"]);
    expect(await macro(a.credencial, textoPago("121"))).toBe("guardado");
    expect(await macro(b.credencial, textoPago("120"))).toBe("guardado");
  });

  it("acepta el mismo pago pasados los 2 minutos", async () => {
    expect(await macro(a.credencial, textoPago("122"))).toBe("guardado");
    sql(`update public.pagos set recibido_en = recibido_en - interval '121 seconds' where negocio_id = '${a.negocio}' and codigo = '122'`);
    expect(await macro(a.credencial, textoPago("122"))).toBe("guardado");
  });
});

it("POST /api/v1/senal actualiza el dispositivo, con o sin cuerpo", async () => {
  expect((await recibirSenal(solicitud(b.credencial, ""))).status).toBe(200);
  const r = await recibirSenal(solicitud(b.credencial, JSON.stringify({ bateria: 80, versionApp: "1.0.0", permisoNotificaciones: true })));
  expect(await r.json()).toEqual({ estado: "recibida" });
  expect(sql(`select bateria, version_app, permiso_notificaciones, ultima_senal_en > now() - interval '1 minute' from public.dispositivos where id = '${b.dispositivo}'`))
    .toEqual(["80|1.0.0|t|t"]);
  expect((await recibirSenal(solicitud(b.credencial, '{"bateria":101}'))).status).toBe(400);
});

describe("aislamiento por la API de Supabase", () => {
  it("cada dueño ve solo su negocio, y una caja solo lo que ella valida", async () => {
    await macro(a.credencial, textoPago("130"));
    await macro(b.credencial, textoPago("131"));
    for (const [propio, ajeno] of [[a, b], [b, a]] as const) {
      const { cliente } = propio.dueno;
      const { data } = await cliente.from("pagos").select("negocio_id");
      expect(new Set(data!.map((p) => p.negocio_id))).toEqual(new Set([propio.negocio]));
      const filtrado = await cliente.from("pagos").select("id").eq("negocio_id", ajeno.negocio);
      expect(filtrado.data).toEqual([]);
    }
    const caja = a.caja.cliente;
    expect((await caja.from("pagos").select("id")).data).toEqual([]);
    const validar = async (codigo: string) =>
      (await caja.rpc("validar_pago", { p_intento: randomUUID(), p_monto_centimos: 100, p_codigo: codigo })).data?.estado;
    expect([await validar("131"), await validar("130"), await validar("130")]).toEqual([expect.stringMatching(/sin_senal|no_llega|ilegible/), "confirmado", "usado"]);
    expect((await caja.from("pagos").select("codigo")).data).toEqual([{ codigo: "130" }]);
  });

  it("no se puede escribir, usar funciones del servidor ni leer hashes", async () => {
    const { cliente } = a.dueno;
    const intentos = await Promise.all([
      cliente.from("pagos").insert({ negocio_id: b.negocio }),
      cliente.from("pagos").update({ pagador: "x" }).eq("negocio_id", a.negocio),
      cliente.from("pagos").delete().eq("negocio_id", a.negocio),
      cliente.from("dispositivos").select("credencial_hash"),
      cliente.rpc("consumir_solicitud", { p_clave: "x", p_limite: 1, p_ventana_segundos: 60 }),
      cliente.rpc("registrar_senal", { p_dispositivo_id: b.dispositivo }),
    ]);
    expect(intentos.map((i) => i.error?.code)).toEqual(Array(6).fill("42501"));
  });
});

describe("tiempo real", () => {
  const unirse = (cliente: SupabaseClient, sucursal: string, privado = true) => {
    const mensajes: unknown[] = [];
    const canal = cliente.channel(`sucursal:${sucursal}`, { config: { private: privado } });
    canal.on("broadcast", { event: "*" }, (m) => mensajes.push(m));
    const estado = new Promise<string>((listo) => canal.subscribe((s) => listo(s)));
    return { mensajes, estado, canal };
  };

  it("avisa solo a su sucursal, sin datos del pago, y B no puede unirse", async () => {
    const cajaA = unirse(a.caja.cliente, a.sucursal);
    const cajaB = unirse(b.caja.cliente, b.sucursal);
    const intrusoB = unirse(b.dueno.cliente, a.sucursal);
    const publico = unirse(a.dueno.cliente, a.sucursal, false);
    expect(await cajaA.estado).toBe("SUBSCRIBED");
    expect(await cajaB.estado).toBe("SUBSCRIBED");
    expect(await intrusoB.estado).toBe("CHANNEL_ERROR");
    await publico.estado;

    expect(await macro(a.credencial, textoPago("140"))).toBe("guardado");
    await vi.waitFor(() => expect(cajaA.mensajes).toHaveLength(1), { timeout: 8000 });
    const recibido = JSON.stringify(cajaA.mensajes);
    expect(recibido).toContain("novedad");
    expect(recibido).not.toMatch(/Persona|140|monto/);

    // Un navegador no puede fingir avisos en el canal privado.
    await cajaA.canal.send({ type: "broadcast", event: "novedad", payload: {} });
    await new Promise((r) => setTimeout(r, 1500));
    expect(cajaA.mensajes).toHaveLength(1);
    expect(cajaB.mensajes).toEqual([]);
    expect(intrusoB.mensajes).toEqual([]);
    expect(publico.mensajes).toEqual([]);
  }, 30_000);
});

// Al final: agotan o anulan los accesos usados arriba.
describe("límites y revocación", () => {
  it("responde 429 al superar el límite del dispositivo", async () => {
    sql(`insert into interno.limites_solicitudes (clave, ventana, cuenta)
      select 'dispositivo:${b.dispositivo}', to_timestamp(floor(extract(epoch from now()) / 60) * 60 + 60 * g), 60 from generate_series(0, 1) g
      on conflict (clave, ventana) do update set cuenta = 60`);
    const r = await recibirAviso(solicitud(b.credencial, aviso()));
    expect(r.status).toBe(429);
    expect(r.headers.get("retry-after")).toBe("60");
  });

  it("una caja y un lector revocados pierden el acceso", async () => {
    sql(`update public.terminales set revocado_en = now() where negocio_id = '${a.negocio}';
         update public.dispositivos set revocado_en = now() where negocio_id = '${a.negocio}'`);
    expect((await a.caja.cliente.from("pagos").select("id")).data).toEqual([]);
    expect((await enviar(a.credencial, aviso()))[0]).toBe(401);
    expect((await recibirSenal(solicitud(a.credencial, ""))).status).toBe(401);
  });
});
