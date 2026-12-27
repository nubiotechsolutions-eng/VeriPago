import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { borrarNegocio, crearNegocio, crearUsuario, servidor, sql, textoPago, type Escenario } from "../pruebas/integracion/escenario";

let e: Escenario;
let superadmin: Awaited<ReturnType<typeof crearUsuario>>;
test.beforeEach(async () => {
  [e, superadmin] = await Promise.all([crearNegocio("Negocio baja"), crearUsuario()]);
  sql(`insert into public.superadmins (usuario_id) values ('${superadmin.id}')`);
});
test.afterEach(async () => {
  if (superadmin) await servidor.auth.admin.deleteUser(superadmin.id);
  if (e) await borrarNegocio(e);
  sql(`delete from public.auditoria where accion = 'eliminar_negocio' and entidad_id = '${e.negocio}'`);
});

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

async function ingresar(page: Page, u: { email: string; password: string }) {
  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(u.email);
  await page.getByLabel("Contraseña").fill(u.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
}

test("el superadmin da un código, desactiva, reactiva y elimina un negocio", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const errores: string[] = [];
  page.on("pageerror", (x) => errores.push(x.message));
  await ingresar(page, superadmin);
  await expect(page.getByRole("heading", { name: "Negocios" })).toBeVisible();
  const tarjeta = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: e.nombre }) });

  // Accesos: el código se puede volver a ver, y sirve para abrir la caja.
  await tarjeta.getByRole("button", { name: "Ver accesos y códigos" }).click();
  await tarjeta.getByLabel("Nombre del vendedor nuevo").fill("Mostrador");
  await tarjeta.getByRole("button", { name: "Crear código" }).click();
  const enlace = tarjeta.locator("code").filter({ hasText: "/caja#codigo=" });
  const destino = await enlace.innerText();
  await page.reload();
  await tarjeta.getByRole("button", { name: "Ver accesos y códigos" }).click();
  await expect(enlace).toHaveText(destino);
  await sinDesborde(page);
  await page.screenshot({ path: test.info().outputPath("accesos.png"), fullPage: true });

  const caja = await (await browser.newContext()).newPage();
  await caja.goto(destino);
  await caja.getByRole("button", { name: "Entrar" }).click();
  await expect(caja.getByRole("heading", { name: e.nombre })).toBeVisible();
  const dueno = await (await browser.newContext()).newPage();
  await ingresar(dueno, e.dueno);
  await expect(dueno.getByRole("heading", { name: e.nombre })).toBeVisible();

  // Desactivar: nadie entra, pero el pago se guarda.
  await tarjeta.getByRole("button", { name: "Desactivar negocio" }).click();
  await tarjeta.getByLabel("Motivo").fill("Prueba");
  await tarjeta.getByRole("button", { name: "Sí, desactivar" }).click();
  await expect(tarjeta.getByText("estado: desactivado")).toBeVisible();
  await caja.reload();
  await expect(caja.getByRole("heading", { name: "Acceso desactivado" })).toBeVisible();
  for (const ruta of ["/panel", "/panel/pagos"]) {
    await dueno.goto(ruta);
    await expect(dueno.getByText(`${e.nombre}: acceso desactivado`)).toBeVisible();
  }
  const r = await page.request.post("/api/v1/macrodroid", {
    headers: { Authorization: `Bearer ${e.credencial}`, "Content-Type": "text/plain; charset=utf-8" },
    data: `Confirmación de Pago\n${textoPago("007", "25")}`,
  });
  expect(await r.json()).toEqual({ estado: "guardado" });

  // Reactivar: la caja vuelve sola, sin otro código.
  await tarjeta.getByRole("button", { name: "Reactivar negocio" }).click();
  await tarjeta.getByLabel("Motivo").fill("Prueba");
  await tarjeta.getByRole("button", { name: "Sí, reactivar" }).click();
  await expect(tarjeta.getByText("estado: prueba")).toBeVisible();
  await expect(caja.getByRole("heading", { name: e.nombre })).toBeVisible({ timeout: 30_000 });
  await caja.getByLabel("Monto (S/)").fill("25");
  await caja.getByLabel("Código", { exact: true }).fill("007");
  await caja.getByRole("button", { name: "Validar pago", exact: true }).last().click();
  await expect(caja.getByText("Pago confirmado")).toBeVisible();

  // Eliminar: exige desactivar antes y escribir el nombre.
  await expect(tarjeta.getByRole("button", { name: "Eliminar para siempre" })).toHaveCount(0);
  await tarjeta.getByRole("button", { name: "Desactivar negocio" }).click();
  await tarjeta.getByLabel("Motivo").fill("Se retira");
  await tarjeta.getByRole("button", { name: "Sí, desactivar" }).click();
  await tarjeta.getByRole("button", { name: "Eliminar para siempre" }).click();
  await tarjeta.getByLabel("Motivo").fill("Se retira");
  const eliminar = tarjeta.getByRole("button", { name: "Eliminar todo" });
  await tarjeta.getByLabel(/para confirmar/).fill("otro nombre");
  await expect(eliminar).toBeDisabled();
  await tarjeta.getByLabel(/para confirmar/).fill(e.nombre);
  await sinDesborde(page);
  await page.screenshot({ path: test.info().outputPath("eliminar.png"), fullPage: true });
  await eliminar.click();
  await expect(page.getByText(`Se eliminó "${e.nombre}"`)).toBeVisible();
  await expect(tarjeta).toHaveCount(0);

  expect(sql(`select count(*) from public.pagos where negocio_id = '${e.negocio}'`)).toEqual(["0"]);
  expect(sql(`select count(*) from auth.users where id = '${e.dueno.id}'`)).toEqual(["0"]);
  await caja.reload();
  await expect(caja.getByRole("heading", { name: "Ingreso del vendedor" })).toBeVisible();
  expect(errores).toEqual([]);
});

test("cinco claves o códigos incorrectos bloquean, y el superadmin desbloquea", async ({ page, browser }) => {
  test.setTimeout(120_000);
  // Conexión propia: las demás pruebas usan la misma computadora a la vez.
  const intruso = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": randomUUID() } });
  const p = await intruso.newPage();
  await p.goto("/ingresar");
  const boton = p.getByRole("button", { name: "Ingresar a mi negocio" });
  await p.getByLabel("Correo").fill(e.dueno.email);
  for (let i = 1; i <= 5; i++) {
    await p.getByLabel("Contraseña").fill(`incorrecta-${i}`);
    await boton.click();
    await expect(p.getByText(i < 5 ? "Correo o contraseña incorrectos." : /^Bloqueado por varios intentos/)).toBeVisible();
    await expect(boton).toBeEnabled();
  }
  // Ni recargando ni con la clave correcta.
  await p.reload();
  await p.getByLabel("Correo").fill(e.dueno.email);
  await p.getByLabel("Contraseña").fill(e.dueno.password);
  await boton.click();
  await expect(p.getByText(/^Bloqueado por varios intentos/)).toBeVisible();

  const estados: number[] = [];
  for (let i = 0; i < 6; i++) estados.push((await intruso.request.post("/api/v1/vinculacion", { data: { codigo: "ABCDE-FGHJK" } })).status());
  expect(estados).toEqual([400, 400, 400, 400, 429, 429]);

  await ingresar(page, superadmin);
  const bloqueo = page.getByRole("region", { name: "Accesos bloqueados" }).getByRole("listitem").filter({ hasText: e.dueno.email });
  await expect(bloqueo).toBeVisible();
  await sinDesborde(page);
  await page.screenshot({ path: test.info().outputPath("bloqueos.png") });
  await bloqueo.getByRole("button", { name: "Desbloquear" }).click();
  await bloqueo.getByRole("button", { name: "Sí, desbloquear" }).click();
  await expect(bloqueo).toHaveCount(0);
  await boton.click();
  await expect(p.getByRole("heading", { name: e.nombre })).toBeVisible();
});
