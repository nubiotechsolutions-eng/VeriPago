import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { borrarNegocio, crearNegocio, sql, type Escenario } from "../pruebas/integracion/escenario";

let a: Escenario;
let b: Escenario;
test.beforeEach(async () => { [a, b] = await Promise.all([crearNegocio("Protegido A"), crearNegocio("Protegido B")]); });
test.afterEach(async () => { await Promise.all([a, b].filter(Boolean).map(borrarNegocio)); });

const sinSeguir = { maxRedirects: 0 };

test("sin sesión no se abre ningún panel ni se registra nada", async ({ request }) => {
  for (const ruta of ["/panel", "/panel/pagos", "/panel/pagos/csv", "/panel/cierres", "/panel/equipo", "/panel/sucursales", "/panel/vendedores", "/superadmin", "/cambiar-clave"]) {
    const r = await request.get(ruta, sinSeguir);
    expect([ruta, r.status(), new URL(r.headers()["location"] ?? "/", "http://x").pathname]).toEqual([ruta, 307, "/ingresar"]);
  }
  for (const api of ["avisos", "macrodroid", "senal"]) {
    for (const clave of ["", "Bearer abc", `Bearer ${"x".repeat(43)}`]) {
      const headers: Record<string, string> = clave ? { Authorization: clave } : {};
      expect([api, (await request.post(`/api/v1/${api}`, { headers, data: "x\ny" })).status()]).toEqual([api, 401]);
    }
    expect([api, (await request.get(`/api/v1/${api}`)).status()]).toEqual([api, 405]);
  }
  expect((await request.post("/api/v1/vinculacion", { headers: { "x-real-ip": randomUUID() }, data: { codigo: "ABCDE-FGHJK" } })).status()).toBe(400);
});

test("un dueño no entra al superadmin ni descarga pagos ajenos, y tiene tope de descargas", async ({ page }) => {
  sql([a, b].map((n, i) => `insert into public.pagos (negocio_id, sucursal_id, dispositivo_id, evento_id, origen, pagador, monto_centimos, codigo)
    values ('${n.negocio}', '${n.sucursal}', '${n.dispositivo}', gen_random_uuid(), 'yape', 'Cliente ${"AB"[i]}*', 100, '007');`).join("\n"));
  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(a.dueno.email);
  await page.getByLabel("Contraseña").fill(a.dueno.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: a.nombre })).toBeVisible();

  await page.goto("/superadmin");
  await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();

  const propio = await (await page.request.get("/panel/pagos/csv")).text();
  expect(propio).toContain("Cliente A*");
  expect(propio).not.toContain("Cliente B*");
  expect(await (await page.request.get(`/panel/pagos/csv?sucursal=${b.sucursal}`)).text()).not.toContain("Cliente B*");
  // Ni abre la caja de otro negocio, aunque sepa su dirección.
  const [cajaA, cajaB] = [a, b].map((n) => sql(`select id from public.terminales where negocio_id = '${n.negocio}'`)[0]!);
  expect((await page.request.get(`/panel/caja/${cajaA}`)).status()).toBe(200);
  expect((await page.request.get(`/panel/caja/${cajaB}`)).status()).toBe(404);

  const estados: number[] = [];
  for (let i = 0; i < 12; i++) estados.push((await page.request.get("/panel/pagos/csv")).status());
  expect(estados).toContain(429);
});
