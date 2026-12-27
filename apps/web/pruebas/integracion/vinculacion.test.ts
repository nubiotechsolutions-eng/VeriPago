import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { vincularCaja } from "@/composicion/ingesta";
import { clienteServidor } from "@/composicion/servidor";
import { mostrarCodigo } from "@/compartido/vinculacion/codigo";
import { NombreRepetido } from "@/compartido/errores/nombre-repetido";
import { negocioDeSucursalPropia } from "@/modulos/negocios/infraestructura/panel-supabase";
import { crearGenerarCodigoCaja } from "@/modulos/terminales/aplicacion/vincular-caja";
import { crearVinculacionSupabase } from "@/modulos/terminales/infraestructura/terminales-supabase";
import { borrarNegocio, crearNegocio, solicitud, sql, type Escenario } from "./escenario";

let a: Escenario;
let b: Escenario;
beforeAll(async () => {
  [a, b] = await Promise.all([crearNegocio("A"), crearNegocio("B")]);
});
// Los códigos malos de una prueba no deben bloquear a la siguiente.
beforeEach(() => { sql("delete from interno.bloqueos where tipo = 'codigo'"); });
afterAll(async () => {
  await Promise.all([a, b].filter(Boolean).map(borrarNegocio));
});

const generar = crearGenerarCodigoCaja(process.env.SUPABASE_SECRET_KEY!, crearVinculacionSupabase(clienteServidor));
let numero = 0;
const nuevo = async (nombre = `Caja nueva ${++numero}`) =>
  generar({ negocioId: a.negocio, sucursalId: a.sucursal, nombre });
const canjear = async (codigo: string) => {
  const r = await vincularCaja(solicitud(null, JSON.stringify({ codigo })));
  return { estado: r.status, cuerpo: (await r.json()) as { accessToken?: string; error?: string } };
};
// Cuentas que no llegaron a ser una caja. No cuenta las que crean otras pruebas a la vez.
const sueltas = () =>
  Number(sql("select count(*) from auth.users where email like '%@cajas.invalid' and id not in (select auth_user_id from public.terminales where auth_user_id is not null)")[0]);

describe("vinculación de una caja", () => {
  it("abre una sesión que solo ve su sucursal, y otro equipo con el mismo código la reemplaza", async () => {
    const codigo = await nuevo();
    const primera = await canjear(mostrarCodigo(codigo).toLowerCase());
    expect(primera.estado).toBe(200);

    const caja = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${primera.cuerpo.accessToken}` } },
    });
    const { data } = await caja.rpc("leer_caja");
    expect(data).toMatchObject({ sucursalId: a.sucursal, negocio: a.nombre, pagos: [] });
    expect((await caja.from("sucursales").select("id")).data).toEqual([{ id: a.sucursal }]);

    const antes = sueltas();
    expect((await canjear(codigo)).estado).toBe(200);
    expect((await caja.rpc("leer_caja")).data).toBeNull();
    await expect.poll(sueltas).toBe(antes);
  });

  it("si varias pantallas usan el código a la vez, queda un vendedor y ninguna cuenta suelta", async () => {
    const antes = sueltas();
    const codigo = await nuevo("Carrera");
    const estados = (await Promise.all([1, 2, 3, 4].map(() => canjear(codigo)))).map((r) => r.estado).sort();
    expect(estados).toEqual([200, 200, 200, 200]);
    await expect.poll(sueltas).toBe(antes);
    expect(sql("select count(*) from public.terminales where nombre = 'Carrera'")).toEqual(["1"]);
  });

  it("no repite el nombre de una caja activa, y otro código anula el anterior", async () => {
    const primero = await nuevo("Mostrador");
    const segundo = await nuevo(" MOSTRADOR ");
    expect((await canjear(primero)).estado).toBe(400);
    expect((await canjear(segundo)).estado).toBe(200);
    await expect(nuevo("mostrador")).rejects.toBeInstanceOf(NombreRepetido);
    sql(`update public.terminales set revocado_en = now() where sucursal_id = '${a.sucursal}' and lower(trim(nombre)) = 'mostrador'`);
    await expect(nuevo("Mostrador")).resolves.toHaveLength(10);
  });

  it("el código no vence", async () => {
    const codigo = await nuevo("Sin apuro");
    expect(sql(`select vence_en = 'infinity' from public.codigos_vinculacion where nombre = 'Sin apuro' and sucursal_id = '${a.sucursal}'`)).toEqual(["t"]);
    expect((await canjear(codigo)).estado).toBe(200);
  });

  it("rechaza un código anulado o inventado sin crear cuentas", async () => {
    const antes = sueltas();
    const codigo = await nuevo();
    sql(`update public.codigos_vinculacion set vence_en = now() - interval '1 second' where sucursal_id = '${a.sucursal}' and usado_en is null`);
    expect((await canjear(codigo)).estado).toBe(400);
    expect((await canjear("ABCDEFGHJK")).estado).toBe(400);
    expect((await canjear("no")).estado).toBe(400);
    await expect.poll(sueltas).toBe(antes);
  });

  it("solo el dueño de la sucursal puede pedir códigos", async () => {
    expect(await negocioDeSucursalPropia(a.dueno.cliente, a.dueno.id, a.sucursal)).toBe(a.negocio);
    expect(await negocioDeSucursalPropia(b.dueno.cliente, b.dueno.id, a.sucursal)).toBeNull();
    expect(await negocioDeSucursalPropia(a.caja.cliente, a.caja.id, a.sucursal)).toBeNull();
  });

  it("bloquea la conexión al quinto código incorrecto, también con uno válido", async () => {
    const codigo = await nuevo();
    let ultimo = 0;
    for (let i = 0; i < 5; i++) ultimo = (await canjear("no")).estado;
    expect((await canjear(codigo)).cuerpo.error).toBe("bloqueado");
    sql("delete from interno.bloqueos where tipo = 'codigo'");
    sql("delete from interno.limites_solicitudes where clave like 'vincular:%'");
    expect(ultimo).toBe(429);
  });
});
